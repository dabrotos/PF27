import {ChevronLeft, Moon, Sun} from 'lucide-react';
import React, {Suspense, lazy, useCallback, useEffect, useRef, useState} from 'react';
import {AuthModal} from './components/AuthModal';
import {CatalogView} from './components/CatalogView';
import {MobileBottomNav, TopBar} from './components/Navigation';
import {OfflineIndicator, PWAInstallButton} from './components/PWAControls';
import type {SetupStatusPayload} from './components/SetupWizardView';
import {
  type TwoFactorModalMode,
  TwoFactorSetupModal,
} from './components/TwoFactorSetupModal';
import {Button} from './components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './components/ui/dialog';
import {useSwipeBack} from './hooks/useSwipeBack';
import {useTheme} from './hooks/useTheme';
import {useLanguage} from './i18n/LanguageContext';
import {ApiError, apiRequest, setAuthToken} from './lib/api';
import type {AppView, AuthUser, UserRolesPayload} from './types';

const AnalyticsView = lazy(() =>
  import('./components/AnalyticsView').then((m) => ({default: m.AnalyticsView})),
);
const CabinetView = lazy(() =>
  import('./components/CabinetView').then((m) => ({default: m.CabinetView})),
);
const EventDetailView = lazy(() =>
  import('./components/EventDetailView').then((m) => ({default: m.EventDetailView})),
);
const InviteLandingView = lazy(() =>
  import('./components/InviteLandingView').then((m) => ({default: m.InviteLandingView})),
);
const JudgingView = lazy(() =>
  import('./components/JudgingView').then((m) => ({default: m.JudgingView})),
);
const OrganizerStudioView = lazy(() =>
  import('./components/OrganizerStudioView').then((m) => ({default: m.OrganizerStudioView})),
);
const OwnerAdminView = lazy(() =>
  import('./components/OwnerAdminView').then((m) => ({default: m.OwnerAdminView})),
);
const SetupWizardView = lazy(() =>
  import('./components/SetupWizardView').then((m) => ({default: m.SetupWizardView})),
);
const StandingsView = lazy(() =>
  import('./components/StandingsView').then((m) => ({default: m.StandingsView})),
);

const MeshBackdrop: React.FC<{isDark: boolean; className: string}> = ({
  isDark,
  className,
}) => (
  <div aria-hidden="true" className={className}>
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
);

export default function App() {
  const [navState, setNavState] = useState<{
    view: AppView;
    eventId: number | null;
    direction: 'push' | 'pop';
  }>({view: 'catalog', eventId: null, direction: 'push'});
  const view = navState.view;
  const selectedEventId = navState.eventId;
  const navDirection = navState.direction;

  const [navHistory, setNavHistory] = useState<
    Array<{view: AppView; eventId: number | null}>
  >([]);
  const navStateRef = useRef(navState);
  navStateRef.current = navState;
  const navHistoryRef = useRef(navHistory);
  navHistoryRef.current = navHistory;

  const scrollToTop = useCallback(() => {
    window.scrollTo({top: 0, behavior: 'auto'});
  }, []);

  const setView = useCallback(
    (nextView: AppView, nextEventId?: number | null, direction: 'push' | 'pop' = 'push') => {
      setNavState((prev) => ({
        view: nextView,
        eventId: nextEventId !== undefined ? nextEventId : prev.eventId,
        direction,
      }));
    },
    [],
  );

  const [organizerStartCreate, setOrganizerStartCreate] = useState(false);
  const [inviteToken, setInviteToken] = useState<string | null>(null);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [roles, setRoles] = useState<UserRolesPayload | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<
    'login' | 'register' | 'reset' | 'owner'
  >('login');
  const [twoFaModalOpen, setTwoFaModalOpen] = useState(false);
  const [twoFaModalMode, setTwoFaModalMode] = useState<TwoFactorModalMode>('warn_prompt');
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [verifyLinkState, setVerifyLinkState] = useState<{
    open: boolean;
    loading: boolean;
    ok: boolean;
    message: string;
  }>({open: false, loading: false, ok: false, message: ''});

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
        } else {
          void refreshRoles();
        }
      })
      .catch(() => {
        void refreshRoles();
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

    const qVerifyToken =
      params.get('verify_email') ||
      (window.location.pathname === '/verify-email' ? params.get('token') : null);
    if (qVerifyToken) {
      setVerifyLinkState({open: true, loading: true, ok: false, message: ''});
      try {
        const cleanUrl = window.location.pathname === '/verify-email' ? '/' : window.location.pathname;
        window.history.replaceState({}, '', cleanUrl);
      } catch {
        // ignore sandboxed history restrictions
      }
      apiRequest<{ok: boolean; email_verified: number; email?: string}>('/auth/verify-email/link', {
        method: 'POST',
        body: JSON.stringify({token: qVerifyToken}),
      })
        .then(() => {
          setVerifyLinkState({open: true, loading: false, ok: true, message: ''});
          setUser((prev) => (prev ? {...prev, email_verified: 1} : prev));
          void refreshRoles();
        })
        .catch((err) => {
          setVerifyLinkState({
            open: true,
            loading: false,
            ok: false,
            message: err instanceof ApiError ? err.message : '',
          });
        });
    }
  }, []);

  const refreshRoles = async (): Promise<UserRolesPayload | null> => {
    try {
      const res = await apiRequest<UserRolesPayload & {user: AuthUser}>('/users/me');
      setUser(res.user);
      const nextRoles: UserRolesPayload = {
        globalRoles: res.globalRoles,
        eventRoles: res.eventRoles,
        participationRoles: res.participationRoles,
      };
      setRoles(nextRoles);
      return nextRoles;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setAuthToken(null);
        setUser(null);
        setRoles(null);
      }
      return null;
    }
  };

  const resolveRoleSummary = (r: UserRolesPayload | null) => {
    const hasGlobal = (code: string) => Boolean(r?.globalRoles.some((g) => g.role_code === code));
    const hasEvent = (code: string) => Boolean(r?.eventRoles.some((e) => e.role_code === code));
    const uOwner = hasGlobal('owner');
    const uEventAdmin = hasGlobal('event_admin') || hasEvent('event_admin');
    const uOrganizer = hasGlobal('organizer') || hasEvent('organizer');
    const uJudge = hasGlobal('judge') || hasEvent('judge');
    return {
      uOwner,
      uEventAdmin,
      uOrganizer,
      uJudge,
      uPrivileged: uOwner || uEventAdmin || uOrganizer || uJudge,
    };
  };

  const handleAuthenticated = async (
    token: string,
    nextUser: AuthUser,
    opts?: {roles?: UserRolesPayload; fromLogin?: boolean},
  ) => {
    setAuthToken(token);
    setUser(nextUser);
    let resolvedRoles = opts?.roles ?? null;
    if (resolvedRoles) {
      setRoles(resolvedRoles);
    } else {
      resolvedRoles = await refreshRoles();
    }

    if (opts?.fromLogin && resolvedRoles) {
      const {uOwner, uEventAdmin, uOrganizer, uJudge, uPrivileged} =
        resolveRoleSummary(resolvedRoles);

      if (navStateRef.current.view !== 'invite') {
        const targetView: AppView = uOwner
          ? 'admin'
          : uEventAdmin || uOrganizer
            ? 'organizer'
            : uJudge
              ? 'judging'
              : 'cabinet';
        setNavHistory((prev) => [
          ...prev.slice(-19),
          {view: navStateRef.current.view, eventId: navStateRef.current.eventId},
        ]);
        setNavState({
          view: targetView,
          eventId: navStateRef.current.eventId,
          direction: 'push',
        });
        try {
          window.history.pushState(
            {pfView: targetView, pfEventId: navStateRef.current.eventId},
            '',
          );
        } catch {
          // ignore
        }
        scrollToTop();
      }

      if (uPrivileged && !nextUser.two_fa_enabled) {
        setTwoFaModalMode('warn_prompt');
        setTwoFaModalOpen(true);
      }
    }
  };

  const handleLogout = () => {
    void apiRequest('/auth/logout', {method: 'POST'}).catch(() => {});
    setAuthToken(null);
    setUser(null);
    setRoles(null);
    setTwoFaModalOpen(false);
    setNavHistory([]);
    if (
      view === 'admin' ||
      view === 'analytics' ||
      view === 'organizer' ||
      view === 'judging' ||
      view === 'cabinet'
    ) {
      setNavState({view: 'catalog', eventId: null, direction: 'pop'});
    }
  };

  const {
    uOwner: isOwner,
    uEventAdmin: isEventAdmin,
    uOrganizer: isOrganizer,
    uJudge: isJudge,
  } = resolveRoleSummary(roles);

  const hasOrganizerAccess = isOwner || isEventAdmin || isOrganizer;
  const hasJudgingAccess = isOwner || isEventAdmin || isJudge;
  const hasAnalyticsAccess = isOwner || isEventAdmin || isOrganizer;

  const pushAndNavigate = useCallback(
    (nextView: AppView, nextEventId: number | null = navStateRef.current.eventId) => {
      const curr = navStateRef.current;
      if (nextView === curr.view && nextEventId === curr.eventId) {
        return;
      }
      if (curr.view !== 'setup') {
        setNavHistory((prev) => [
          ...prev.slice(-19),
          {view: curr.view, eventId: curr.eventId},
        ]);
      }
      setNavState({view: nextView, eventId: nextEventId, direction: 'push'});
      try {
        window.history.pushState({pfView: nextView, pfEventId: nextEventId}, '');
      } catch {
        // ignore history sandbox restrictions
      }
      scrollToTop();
    },
    [scrollToTop],
  );

  const goBack = useCallback(() => {
    const stack = navHistoryRef.current;
    if (stack.length === 0) {
      if (navStateRef.current.view !== 'catalog') {
        setNavState({view: 'catalog', eventId: null, direction: 'pop'});
        scrollToTop();
      }
      return;
    }
    const nextStack = [...stack];
    const target = nextStack.pop()!;
    setNavHistory(nextStack);
    setNavState({view: target.view, eventId: target.eventId, direction: 'pop'});
    scrollToTop();
  }, [scrollToTop]);

  useEffect(() => {
    const handlePopState = () => {
      const stack = navHistoryRef.current;
      if (stack.length > 0) {
        const nextStack = [...stack];
        const target = nextStack.pop()!;
        setNavHistory(nextStack);
        setNavState({view: target.view, eventId: target.eventId, direction: 'pop'});
        scrollToTop();
      } else if (navStateRef.current.view !== 'catalog' && navStateRef.current.view !== 'setup') {
        setNavState({view: 'catalog', eventId: null, direction: 'pop'});
        scrollToTop();
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [scrollToTop]);

  const swipeEnabled =
    (navHistory.length > 0 || view !== 'catalog') &&
    view !== 'setup' &&
    !authModalOpen &&
    !twoFaModalOpen &&
    !showLegalModal;

  const {swipeOffset, isSwiping, readyToTrigger} = useSwipeBack({
    enabled: swipeEnabled,
    onBack: goBack,
  });

  const openEvent = (id: number) => {
    pushAndNavigate('event_detail', id);
  };

  const openStandings = (id: number) => {
    pushAndNavigate('standings', id);
  };

  const openOrganizer = (id: number) => {
    setOrganizerStartCreate(false);
    pushAndNavigate('organizer', id);
  };

  const openCreateEvent = () => {
    setOrganizerStartCreate(true);
    pushAndNavigate('organizer', selectedEventId);
  };

  const openJudging = (id: number) => {
    pushAndNavigate('judging', id);
  };

  return (
    <div className="relative min-h-screen flex flex-col text-foreground">
      {/* Storm Grey / Matte Black / Safety Orange Mesh Backdrop with 4 blurred orbs */}
      <MeshBackdrop
        isDark={isDark}
        className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      />

      {/* Top/Bottom chrome veil using the exact live mesh backdrop so scrolled content disappears behind TopBar & MobileBottomNav while preserving full background transparency */}
      {!setupStatus?.setupRequired && (
        <MeshBackdrop
          isDark={isDark}
          className="fixed inset-0 z-30 overflow-hidden pointer-events-none chrome-backdrop-veil"
        />
      )}

      {!setupStatus?.setupRequired && (
        <TopBar
          currentView={view}
          onNavigate={(next) => {
            setOrganizerStartCreate(false);
            pushAndNavigate(next, selectedEventId);
          }}
          user={user}
          isOwner={isOwner}
          hasOrganizerAccess={hasOrganizerAccess}
          hasJudgingAccess={hasJudgingAccess}
          hasAnalyticsAccess={hasAnalyticsAccess}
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

      {/* iOS 27 Swipe-Back Edge Pill Indicator (Mobile & Tablet) */}
      {isSwiping && (
        <div
          data-testid="swipe-back-indicator"
          aria-label={t.nav.swipeBackHint}
          className={`pointer-events-none fixed left-3 top-1/2 z-50 flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-2xl shadow-xl transition-colors duration-150 ${
            readyToTrigger
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-white/70 dark:border-white/30 bg-white/85 dark:bg-[#242528]/85 text-foreground'
          }`}
          style={{
            transform: `translate3d(${Math.min(28, swipeOffset * 0.28)}px, -50%, 0) scale(${
              readyToTrigger ? 1.08 : 0.88 + Math.min(0.16, swipeOffset / 500)
            })`,
            opacity: Math.min(1, swipeOffset / 28),
          }}
        >
          <ChevronLeft className="h-5 w-5" />
        </div>
      )}

      <main
        className={`mx-auto w-full max-w-6xl min-w-0 flex-1 overflow-x-clip pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] ${
          !setupStatus?.setupRequired
            ? 'pt-[calc(4.5rem+var(--app-top-inset))]'
            : 'pt-8 sm:pt-10'
        } pb-[calc(5.25rem+var(--app-bottom-inset))] md:pb-12 ${
          swipeEnabled ? 'touch-pan-y' : ''
        }`}
        style={
          isSwiping
            ? {
                transform: `translate3d(${swipeOffset * 0.18}px, 0, 0)`,
                transition: 'none',
              }
            : {
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }
        }
      >
        <div
          key={`${view}-${selectedEventId ?? 'root'}`}
          className={navDirection === 'pop' ? 'animate-ios-pop' : 'animate-ios-push'}
        >
        <Suspense
          fallback={
            <div className="py-24 text-center text-sm text-muted-foreground">
              {t.loadingApp}
            </div>
          }
        >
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
            onOpenCabinet={() => pushAndNavigate('cabinet')}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isDark={isDark}
          />
        )}

        {view === 'event_detail' && selectedEventId && (
          <EventDetailView
            eventId={selectedEventId}
            user={user}
            onBack={goBack}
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
          <StandingsView
            initialEventId={selectedEventId}
            user={user}
            onOpenAuth={() => {
              setAuthModalMode('login');
              setAuthModalOpen(true);
            }}
          />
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
            onOpenAdmin={() => pushAndNavigate('admin')}
            onOpenTwoFa={(mode) => {
              setTwoFaModalMode(mode);
              setTwoFaModalOpen(true);
            }}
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
              setAuthModalMode(setupStatus?.hasOwner ? 'login' : 'owner');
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
        </Suspense>
        </div>
      </main>

      <footer className="relative hidden md:block mx-auto w-full max-w-6xl pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] pb-8">
        <div className="liquid-glass w-full min-h-14 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 gap-y-2 rounded-[28px] lg:rounded-full border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 px-4 sm:px-5 py-2 lg:py-0 text-xs text-muted-foreground backdrop-blur-2xl">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-2 font-bold tracking-tight text-foreground shrink-0">
              <img
                src="/logo.png"
                alt="PlaceFest"
                className="h-5 w-5 rounded-full object-cover shrink-0 bg-white"
              />
              PlaceFest
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 lg:gap-3 min-w-0">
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
            <PWAInstallButton compact />
          </div>
        </div>
      </footer>

      {!setupStatus?.setupRequired && (
        <MobileBottomNav
          currentView={view}
          onNavigate={(next) => {
            setOrganizerStartCreate(false);
            pushAndNavigate(next, selectedEventId);
          }}
          isOwner={isOwner}
          hasOrganizerAccess={hasOrganizerAccess}
          hasJudgingAccess={hasJudgingAccess}
        />
      )}

      <OfflineIndicator />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        initialMode={authModalMode}
      />

      <TwoFactorSetupModal
        open={twoFaModalOpen}
        mode={twoFaModalMode}
        onClose={() => setTwoFaModalOpen(false)}
        onStatusChanged={(enabled) => {
          setUser((prev) => (prev ? {...prev, two_fa_enabled: enabled ? 1 : 0} : prev));
          refreshRoles();
        }}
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

      <Dialog
        open={verifyLinkState.open}
        onOpenChange={(open) => setVerifyLinkState((prev) => ({...prev, open}))}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              {t.cabinet.verifyLinkModalTitle}
            </DialogTitle>
            <DialogDescription
              className={`pt-2 text-sm leading-relaxed ${
                verifyLinkState.loading
                  ? 'text-muted-foreground'
                  : verifyLinkState.ok
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
              }`}
            >
              {verifyLinkState.loading
                ? t.cabinet.verifyLinkChecking
                : verifyLinkState.ok
                  ? t.cabinet.verifyLinkOk
                  : verifyLinkState.message || t.cabinet.verifyLinkFailed}
            </DialogDescription>
          </DialogHeader>
          <Button
            type="button"
            variant="default"
            className="mt-4 w-full"
            onClick={() => setVerifyLinkState((prev) => ({...prev, open: false}))}
          >
            {t.footer.close}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
