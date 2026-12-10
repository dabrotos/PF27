import {
  AlertCircle,
  ArrowLeft,
  Cloud,
  CloudFog,
  CloudRain,
  CloudSnow,
  Gavel,
  Loader2,
  MapPin,
  Navigation,
  Settings,
  Sun,
  Trophy,
  Users,
  Wind,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {apiRequest} from '../lib/api';
import {
  buildNavigatorLinks,
  detectNavigatorPlatform,
  getCurrentUserCoords,
  triggerAnchorNavigation,
  type GeoCoords,
} from '../lib/navigation';
import type {
  AuthUser,
  EffectiveAccess,
  EventItem,
  FormFieldItem,
  StageItem,
} from '../types';
import {ApplicationModal} from './ApplicationModal';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Card} from './ui/card';

interface EventDetailViewProps {
  eventId: number;
  user: AuthUser | null;
  onBack: () => void;
  onOpenStandings: (eventId: number) => void;
  onOpenOrganizer: (eventId: number) => void;
  onOpenJudging: (eventId: number) => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onOpenAuth: () => void;
}

interface TeamSummary {
  id: number;
  name: string;
  captain_name: string;
  members_count: number;
}

export const EventDetailView: React.FC<EventDetailViewProps> = ({
  eventId,
  user,
  onBack,
  onOpenStandings,
  onOpenOrganizer,
  onOpenJudging,
  onAuthenticated,
  onOpenAuth,
}) => {
  const {
    t,
    formatDate,
    getFormatLabel,
    getMetricLabel,
    getAppStatusLabel,
    getCountryName,
    getCityName,
  } = useLanguage();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [stages, setStages] = useState<StageItem[]>([]);
  const [fields, setFields] = useState<FormFieldItem[]>([]);
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [access, setAccess] = useState<EffectiveAccess | null>(null);
  const [weather, setWeather] = useState<{temp: number; windSpeed: number; weatherCode: number} | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [userCoords, setUserCoords] = useState<GeoCoords | null>(null);
  const [locatingRoute, setLocatingRoute] = useState(false);
  const [routePanelOpen, setRoutePanelOpen] = useState(false);

  const loadDetail = () => {
    setLoading(true);
    setError(null);
    apiRequest<{
      event: EventItem;
      stages: StageItem[];
      fields: FormFieldItem[];
      teams: TeamSummary[];
      myAccess: EffectiveAccess;
    }>(`/events/${eventId}`)
      .then((detail) => {
        setEvent(detail.event);
        setStages(detail.stages);
        setFields(detail.fields);
        setTeams(detail.teams);
        setAccess(detail.myAccess);
      })
      .catch((err) => setError(err.message || t.detail.loadError))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, user?.id]);

  useEffect(() => {
    if (!event) return;
    apiRequest<{weather: {temp: number; windSpeed: number; weatherCode: number} | null}>(
      `/widgets/live?lat=${event.lat}&lng=${event.lng}`,
    )
      .then((res) => setWeather(res.weather))
      .catch(() => {});
  }, [event]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    navigator.permissions
      .query({name: 'geolocation'})
      .then((status) => {
        if (status.state === 'granted') {
          void getCurrentUserCoords(2500).then((coords) => {
            if (coords) setUserCoords(coords);
          });
        }
      })
      .catch(() => {});
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-40 rounded bg-muted" />
        <div className="h-72 rounded-xl bg-card border border-border" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error || t.detail.notFound}</AlertDescription>
      </Alert>
    );
  }

  const cityLabel = getCityName(event);
  const countryLabel = getCountryName({
    iso: event.country_iso,
    name_ru: event.country_name,
    name_en: event.country_name_en,
  });

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-brand transition-colors cursor-pointer ios-press"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.detail.backToCatalog}
      </button>

      {/* Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 relative overflow-hidden rounded-[28px] border border-white/65 dark:border-white/30 bg-[#141517] min-h-[280px] sm:min-h-[340px] lg:min-h-[380px] liquid-glass animate-ios-card flex flex-col">
          {event.image_url || event.image_mobile_url ? (
            <>
              <picture className="contents">
                {event.image_mobile_url && (
                  <source
                    media="(max-width: 639px)"
                    srcSet={event.image_mobile_url}
                  />
                )}
                <img
                  src={event.image_url || event.image_mobile_url || ''}
                  alt={event.title}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </picture>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121316]/90 via-[#121316]/30 to-[#121316]/15" />
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center font-mono text-xs text-slate-300">
              {getFormatLabel(event.format)}
            </div>
          )}

          <div className="pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-6 p-4 sm:p-5">
            <div className="flex justify-end">
              {weather && (
                <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#121316]/75 px-3.5 py-1.5 text-xs text-white backdrop-blur-xl max-w-full">
                  {weather.weatherCode <= 1 ? (
                    <Sun className="h-3.5 w-3.5 shrink-0 text-[#FF5F00]" />
                  ) : weather.weatherCode === 45 || weather.weatherCode === 48 ? (
                    <CloudFog className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  ) : (weather.weatherCode >= 71 && weather.weatherCode <= 77) ||
                    weather.weatherCode >= 85 ? (
                    <CloudSnow className="h-3.5 w-3.5 shrink-0 text-slate-100" />
                  ) : weather.weatherCode >= 51 ? (
                    <CloudRain className="h-3.5 w-3.5 shrink-0 text-[#FF6E1A]" />
                  ) : (
                    <Cloud className="h-3.5 w-3.5 shrink-0 text-slate-200" />
                  )}
                  <span className="font-mono font-bold tabular-nums">
                    {weather.temp > 0 ? '+' : ''}
                    {weather.temp}°
                  </span>
                  <span className="text-slate-300 inline-flex items-center gap-1 font-mono tabular-nums">
                    <Wind className="h-3 w-3 shrink-0 text-[#FF6E1A]" />
                    {weather.windSpeed} {t.detail.windUnit}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0 text-xs text-slate-100">
                <div className="font-semibold text-[#FF6E1A]">
                  {getFormatLabel(event.format)}
                </div>
                <div className="mt-0.5 font-medium break-words">
                  {cityLabel}, {countryLabel}
                </div>
              </div>
              <div className="text-left sm:text-right font-mono text-xs text-white tabular-nums">
                <div>
                  {formatDate(event.start_date)} — {formatDate(event.end_date)}
                </div>
                <div className="mt-0.5 text-slate-300">
                  {event.team_limit === 0
                    ? t.detail.teamsUnlimited
                    : `${t.detail.teamsUpTo} ${event.team_limit} ${t.detail.pplUnit}`}
                </div>
              </div>
            </div>
          </div>
        </div>

        <Card variant="matte" className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-7">
          <div>
            <div className="font-mono text-xs text-brand">
              {getFormatLabel(event.format)} · {cityLabel}, {countryLabel}
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-[1.65rem] font-extrabold leading-tight tracking-tight text-foreground [text-wrap:balance]">
              {event.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {event.description}
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-y-3.5 gap-x-4 border-t border-border pt-4 text-xs">
              <div>
                <dt className="text-muted-foreground">{t.detail.datesLabel}</dt>
                <dd className="mt-0.5 font-semibold font-mono text-foreground tabular-nums">
                  {formatDate(event.start_date)} — {formatDate(event.end_date)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t.detail.deadlineLabel}</dt>
                <dd className="mt-0.5 font-semibold font-mono text-foreground tabular-nums">
                  {formatDate(event.application_deadline)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t.detail.teamLimitLabel}</dt>
                <dd className="mt-0.5 font-semibold font-mono text-foreground tabular-nums">
                  {event.team_limit === 0
                    ? t.detail.unlimited
                    : `${t.detail.upTo} ${event.team_limit} ${t.detail.pplUnit}`}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t.detail.autoAcceptLabel}</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {event.auto_accept ? t.detail.autoAcceptYes : t.detail.autoAcceptNo}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t.detail.staffPartLabel}</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {event.allow_staff_participation ? t.detail.allowed : t.detail.forbidden}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t.detail.organizerLabel}</dt>
                <dd className="mt-0.5 font-semibold text-foreground truncate">
                  {event.organizer_name}
                </dd>
              </div>
              <div className="col-span-2 border-t border-border/60 pt-3">
                <dt className="text-muted-foreground flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-brand" />
                  {t.detail.venueLabel}
                </dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {event.venue_address
                    ? event.venue_address
                    : `${cityLabel}, ${countryLabel} (${t.detail.venueCityFallback})`}
                </dd>
                {event.venue_lat !== null &&
                  event.venue_lat !== undefined &&
                  event.venue_lng !== null &&
                  event.venue_lng !== undefined && (
                    <dd className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {t.detail.venueCoordsPrefix} {Number(event.venue_lat).toFixed(5)},{' '}
                      {Number(event.venue_lng).toFixed(5)}
                    </dd>
                  )}
              </div>
            </dl>
          </div>

          <div className="mt-6 space-y-3 border-t border-border pt-5">
            {access?.staffConflictBlocked && (
              <Alert variant="warning" className="text-xs p-3">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-brand" />
                <AlertDescription>
                  {t.detail.staffConflict.replace('{roles}', access.staffRoles.join(', '))}
                </AlertDescription>
              </Alert>
            )}

            {access?.myApplication ? (
              <div className="rounded-2xl border border-white/60 dark:border-white/25 bg-white/50 dark:bg-white/10 p-4 text-xs text-foreground backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-muted-foreground">
                    {t.detail.applicationNum}{access.myApplication.id}
                  </span>
                  <span className="font-semibold text-brand">
                    {getAppStatusLabel(access.myApplication.status)}
                  </span>
                </div>
                {access.myApplication.team_name && (
                  <div className="mt-1 font-medium text-foreground">
                    {t.detail.teamPrefix} «{access.myApplication.team_name}»
                  </div>
                )}
              </div>
            ) : (
              <Button
                type="button"
                size="lg"
                disabled={Boolean(access?.staffConflictBlocked)}
                onClick={() => setApplyOpen(true)}
                className="w-full"
              >
                {t.detail.applyCta}
              </Button>
            )}

            {(() => {
              const targetLat = Number(event.venue_lat ?? event.lat);
              const targetLng = Number(event.venue_lng ?? event.lng);
              const hasTargetCoords = Number.isFinite(targetLat) && Number.isFinite(targetLng);
              if (!hasTargetCoords) return null;

              const links = buildNavigatorLinks({
                lat: targetLat,
                lng: targetLng,
                address: event.venue_address || `${cityLabel}, ${countryLabel}`,
                title: event.title,
                fromCoords: userCoords,
              });
              const {isMobile, isIOS} = detectNavigatorPlatform();

              const handleBuildRoute = async () => {
                setRoutePanelOpen(true);
                let coords = userCoords;
                if (!coords) {
                  setLocatingRoute(true);
                  coords = await getCurrentUserCoords(3500);
                  setLocatingRoute(false);
                  if (coords) setUserCoords(coords);
                }
                const freshLinks = buildNavigatorLinks({
                  lat: targetLat,
                  lng: targetLng,
                  address: event.venue_address || `${cityLabel}, ${countryLabel}`,
                  title: event.title,
                  fromCoords: coords,
                });
                triggerAnchorNavigation(freshLinks.primaryUrl);
              };

              return (
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={locatingRoute}
                    onClick={handleBuildRoute}
                    className="w-full min-h-[42px] border-brand/45 text-foreground hover:border-brand"
                  >
                    {locatingRoute ? (
                      <Loader2 className="h-4 w-4 animate-spin text-brand" />
                    ) : (
                      <Navigation className="h-4 w-4 text-brand" />
                    )}
                    {locatingRoute ? t.detail.locatingRouteBtn : t.detail.buildRouteBtn}
                  </Button>

                  {routePanelOpen && (
                    <div className="rounded-2xl border border-slate-900/12 dark:border-white/20 bg-white/55 dark:bg-white/10 p-3 space-y-2 text-xs">
                      <div className="text-[11px] text-muted-foreground">
                        {userCoords
                          ? `${t.detail.routeFromUserNote} (${userCoords.lat.toFixed(4)}, ${userCoords.lng.toFixed(4)})`
                          : t.detail.routeCityCenterNote}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {isMobile && (
                          <a
                            href={links.yandexNaviUri}
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground hover:opacity-90"
                          >
                            <Navigation className="h-3 w-3" />
                            {t.detail.routeOpenYandexNavi}
                          </a>
                        )}
                        <a
                          href={links.yandexWebUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 dark:border-white/25 bg-white/75 dark:bg-white/12 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:border-brand"
                        >
                          <Navigation className="h-3 w-3 text-brand" />
                          {t.detail.routeOpenYandexMaps}
                        </a>
                        <a
                          href={links.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 dark:border-white/25 bg-white/75 dark:bg-white/12 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:border-brand"
                        >
                          {t.detail.routeOpenGoogleMaps}
                        </a>
                        {isIOS && (
                          <a
                            href={links.appleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 dark:border-white/25 bg-white/75 dark:bg-white/12 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:border-brand"
                          >
                            {t.detail.routeOpenAppleMaps}
                          </a>
                        )}
                        {isMobile && !isIOS && (
                          <a
                            href={links.geoUri}
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 dark:border-white/25 bg-white/75 dark:bg-white/12 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:border-brand"
                          >
                            {t.detail.routeOpenDeviceNav}
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenStandings(event.id)}
                className="flex-1 min-h-[42px]"
              >
                <Trophy className="h-4 w-4 text-brand" />
                {t.detail.standingsCta}
              </Button>
              {access?.canJudge && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenJudging(event.id)}
                  className="min-h-[42px]"
                >
                  <Gavel className="h-4 w-4" />
                  {t.detail.judgingCta}
                </Button>
              )}
              {access?.canManageEvent && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenOrganizer(event.id)}
                  className="min-h-[42px]"
                >
                  <Settings className="h-4 w-4" />
                  {t.detail.manageCta}
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Stages & Teams Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-foreground">
              {t.detail.stagesTitle}
            </h2>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {t.detail.totalStages}: {stages.length}
            </span>
          </div>
          <div className="mt-4 divide-y divide-border">
            {stages.map((st) => (
              <div
                key={st.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3.5 text-sm"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                    {String(st.stage_order).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 break-words">
                    <div className="flex items-center gap-2">
                      {st.status === 'active' && (
                        <span
                          className="h-2 w-2 rounded-[2px] bg-primary inline-block shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="font-semibold text-foreground">{st.title}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {t.detail.metricPrefix}: {getMetricLabel(st.metric_type)} ·{' '}
                      {t.detail.judgesPrefix}: {st.judges_count}
                    </div>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold ${
                    st.status === 'published'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : st.status === 'active'
                        ? 'text-brand'
                        : 'text-muted-foreground'
                  }`}
                >
                  {st.status === 'published'
                    ? t.detail.stagePublished
                    : st.status === 'active'
                      ? t.detail.stageActive
                      : t.detail.stagePending}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="framed" className="lg:col-span-5 p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-foreground">
              {t.detail.teamsTitle} ({teams.length})
            </h2>
            <span className="text-xs text-muted-foreground inline-flex items-center gap-1 shrink-0">
              <MapPin className="h-3.5 w-3.5 text-brand" />
              {cityLabel}
            </span>
          </div>
          {teams.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t.detail.noTeams}</p>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {teams.map((tm) => (
                <div
                  key={tm.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 break-words">
                    <div className="font-semibold text-foreground">{tm.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {t.detail.captainLabel}: {tm.captain_name}
                    </div>
                  </div>
                  <div className="shrink-0 text-xs font-mono text-foreground/80 tabular-nums inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    {event.team_limit > 0
                      ? `${tm.members_count}/${event.team_limit}`
                      : tm.members_count}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <ApplicationModal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        event={event}
        fields={fields}
        user={user}
        onOpenLogin={() => {
          setApplyOpen(false);
          onOpenAuth();
        }}
        onSuccess={(authUpdate) => {
          if (authUpdate) {
            onAuthenticated(authUpdate.token, authUpdate.user);
          }
          loadDetail();
        }}
      />
    </div>
  );
};
