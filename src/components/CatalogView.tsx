import {
  ArrowUpRight,
  Calendar,
  Clock,
  Cloud,
  CloudFog,
  CloudRain,
  CloudSnow,
  Compass,
  Globe,
  List,
  Map as MapIcon,
  MapPin,
  Search,
  Sun,
  Trophy,
  User,
  Users,
  Wind,
} from 'lucide-react';
import React, {Suspense, lazy, useEffect, useMemo, useRef, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {apiRequest} from '../lib/api';
import {
  formatStageTimeWindow,
  getEventLifecycleState,
  getStageLifecycleState,
} from '../lib/stageHelpers';
import type {DictionaryCity, DictionaryCountry, EventItem} from '../types';
import {CityAutocomplete} from './CityAutocomplete';
import {LifecycleBadge} from './LifecycleBadge';

const YandexCityMap = lazy(() =>
  import('./YandexCityMap').then((m) => ({default: m.YandexCityMap})),
);
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Card} from './ui/card';
import {Input, Select} from './ui/input';
import {TabsList, TabsTrigger} from './ui/tabs';

interface CatalogViewProps {
  onSelectEvent: (eventId: number) => void;
  onOpenStandings: (eventId: number) => void;
  onOpenCabinet: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isDark?: boolean;
}

interface WeatherData {
  temp: number;
  windSpeed: number;
  weatherCode: number;
}

function getWeatherKind(
  code: number,
): 'sun' | 'cloud' | 'rain' | 'snow' | 'fog' | 'variable' {
  if (code === 0 || code === 1) return 'sun';
  if (code === 2 || code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) {
    return 'rain';
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return 'snow';
  }
  return 'variable';
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  onSelectEvent,
  onOpenStandings,
  onOpenCabinet,
  searchQuery,
  onSearchChange,
  isDark = true,
}) => {
  const {t, formatDate, getFormatLabel, getCountryName, getCityName} = useLanguage();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [countries, setCountries] = useState<DictionaryCountry[]>([]);
  const [cities, setCities] = useState<DictionaryCity[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [selectedWeatherEvent, setSelectedWeatherEvent] = useState<EventItem | null>(null);
  const weatherLocalCache = useRef<Map<string, WeatherData>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [countryId, setCountryId] = useState<string>('');
  const [cityId, setCityId] = useState<string>('');
  const [format, setFormat] = useState<string>('all');
  const [displayMode, setDisplayMode] = useState<'list' | 'map'>('list');
  const [hoveredMapEventId, setHoveredMapEventId] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<{items: DictionaryCountry[]}>('/dictionaries/countries'),
      apiRequest<{items: DictionaryCity[]}>('/dictionaries/cities'),
    ])
      .then(([co, ci]) => {
        setCountries(co.items);
        setCities(ci.items);
      })
      .catch(() => {});
  }, []);

  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setDebouncedSearch('');
      return;
    }
    const timer = window.setTimeout(() => setDebouncedSearch(trimmed), 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (countryId) params.set('country_id', countryId);
    if (cityId) params.set('city_id', cityId);
    if (format && format !== 'all') params.set('format', format);
    if (debouncedSearch) params.set('q', debouncedSearch);

    const qs = params.toString();
    apiRequest<{items: EventItem[]}>(qs ? `/events?${qs}` : '/events')
      .then((res) => {
        if (cancelled) return;
        setEvents(res.items);
        if (!qs) {
          setAllEvents(res.items);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || t.catalog.loadError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [countryId, cityId, format, debouncedSearch, t.catalog.loadError]);

  const liveMetrics = useMemo(() => {
    const uniqueCities = new Set(events.map((e) => e.city_name)).size;
    const totalApps = events.reduce((acc, e) => acc + (e.applications_count ?? 0), 0);
    return {
      eventsCount: events.length,
      citiesCount: uniqueCities,
      appsCount: totalApps,
    };
  }, [events]);

  const spotlight = useMemo(() => {
    const source = allEvents.length > 0 ? allEvents : events;
    if (source.length === 0) return null;
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = source.filter(
      (ev) => ev.start_date >= today || ev.end_date >= today,
    );
    const pool = upcoming.length > 0 ? [...upcoming] : [...source];
    pool.sort((a, b) => {
      const diff = (b.applications_count ?? 0) - (a.applications_count ?? 0);
      if (diff !== 0) return diff;
      return a.start_date.localeCompare(b.start_date);
    });
    return pool[0] || null;
  }, [allEvents, events]);

  const activeWeatherEvent = selectedWeatherEvent || spotlight;

  useEffect(() => {
    if (!activeWeatherEvent) return;
    const lat = activeWeatherEvent.lat;
    const lng = activeWeatherEvent.lng;
    const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    const cached = weatherLocalCache.current.get(key);
    if (cached) {
      setWeather(cached);
      return;
    }

    let cancelled = false;
    apiRequest<{weather: WeatherData | null}>(`/widgets/live?lat=${lat}&lng=${lng}`)
      .then((res) => {
        if (cancelled || !res.weather) return;
        weatherLocalCache.current.set(key, res.weather);
        setWeather(res.weather);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeWeatherEvent]);

  const formatButtons = [
    {id: 'all', label: t.catalog.allFormats},
    {id: 'car_audio', label: t.catalog.formatAudio},
    {id: 'sport', label: t.catalog.formatSport},
    {id: 'city_quest', label: t.catalog.formatQuest},
    {id: 'tuning_expo', label: t.catalog.formatExpo},
    {id: 'quiz', label: t.catalog.formatQuiz},
  ];

  const weatherKind = weather ? getWeatherKind(weather.weatherCode) : null;
  const weatherLabel =
    weatherKind === 'sun'
      ? t.catalog.weatherClear
      : weatherKind === 'cloud'
        ? t.catalog.weatherCloudy
        : weatherKind === 'fog'
          ? t.catalog.weatherFog
          : weatherKind === 'rain'
            ? t.catalog.weatherPrecip
            : weatherKind === 'snow'
              ? t.catalog.weatherSnow
              : weatherKind === 'variable'
                ? t.catalog.weatherVariable
                : t.catalog.weatherLoading;

  return (
    <div className="space-y-8">
      {/* Asymmetric Bento Grid Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <Card
          variant="matte"
          interactive
          className="lg:col-span-8 flex flex-col justify-between gap-5 p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display text-[clamp(2.5rem,4.5vw,3.75rem)] font-extrabold leading-[0.95] tracking-[-0.04em] text-foreground">
              Place<span className="text-brand">Fest</span>
            </h1>

            <div className="flex flex-wrap items-center gap-4 sm:gap-5 text-xs">
              <div>
                <div className="text-muted-foreground">{t.catalog.eventsStat}</div>
                <div className="font-mono text-lg font-bold text-foreground tabular-nums">
                  {loading ? '—' : liveMetrics.eventsCount}
                </div>
              </div>
              <div className="border-l border-slate-900/12 dark:border-white/20 pl-4 sm:pl-5">
                <div className="text-muted-foreground">{t.catalog.citiesStat}</div>
                <div className="font-mono text-lg font-bold text-foreground tabular-nums">
                  {loading ? '—' : liveMetrics.citiesCount}
                </div>
              </div>
              <div className="border-l border-slate-900/12 dark:border-white/20 pl-4 sm:pl-5">
                <div className="text-muted-foreground">{t.catalog.appsStat}</div>
                <div className="font-mono text-lg font-bold text-brand tabular-nums">
                  {loading ? '—' : liveMetrics.appsCount}
                </div>
              </div>
            </div>
          </div>

          {spotlight ? (() => {
            const spotlightStages = spotlight.nearest_stage ? [spotlight.nearest_stage] : [];
            const spotlightLifecycle = getEventLifecycleState(spotlight, spotlightStages);
            const ns = spotlight.nearest_stage;
            const nsLifecycle = ns ? getStageLifecycleState(ns, spotlight) : null;
            const timeWin = ns ? formatStageTimeWindow(ns.start_time, ns.end_time) : null;
            const canRegisterSpotlight = ns
              ? Boolean(nsLifecycle?.registration.isOpen)
              : spotlightLifecycle.registration.isOpen;
            return (
              <div
                onMouseEnter={() => setSelectedWeatherEvent(spotlight)}
                className="relative overflow-hidden rounded-[20px] border border-white/40 dark:border-white/22 bg-[#141517] min-h-[260px] sm:min-h-[300px] flex flex-col justify-end"
              >
                {(spotlight.image_url || spotlight.image_mobile_url) && (
                  <>
                    <picture className="contents">
                      {spotlight.image_mobile_url && (
                        <source
                          media="(max-width: 639px)"
                          srcSet={spotlight.image_mobile_url}
                        />
                      )}
                      <img
                        src={spotlight.image_url || spotlight.image_mobile_url || ''}
                        alt={spotlight.title}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </picture>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121316]/92 via-[#121316]/45 to-[#121316]/15" />
                  </>
                )}

                <div className="relative z-10 p-5 sm:p-6 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                    <div className="flex flex-wrap items-center gap-2">
                      <LifecycleBadge phase={spotlightLifecycle.phase} kind="event" onDark />
                      <span className="font-medium">
                        {t.catalog.popularUpcoming} · {getFormatLabel(spotlight.format)} ·{' '}
                        {getCityName(spotlight)}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-[#FF6E1A] tabular-nums">
                      {t.catalog.appsCount}: {spotlight.applications_count ?? 0} ·{' '}
                      {formatDate(spotlight.start_date)}
                    </span>
                  </div>

                  <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white [text-wrap:balance]">
                    {spotlight.title}
                  </h2>

                  {ns && nsLifecycle && (
                    <div className="rounded-xl border border-white/25 bg-black/35 px-3.5 py-2 text-xs text-slate-100 backdrop-blur-md">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold text-[#FF6E1A]">
                          {t.catalog.nearestStageLabel}:
                        </span>
                        <span className="font-semibold text-white">{ns.title}</span>
                        <LifecycleBadge phase={nsLifecycle.phase} kind="stage" onDark />
                        {ns.start_date && (
                          <span className="font-mono text-slate-200 tabular-nums">
                            · {formatDate(ns.start_date)}
                            {timeWin ? `, ${timeWin}` : ''}
                          </span>
                        )}
                      </div>
                      {ns.venue_address && (
                        <div className="mt-0.5 text-[11px] text-slate-300 truncate">
                          {ns.venue_address}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Button
                      type="button"
                      variant="default"
                      onClick={() => onSelectEvent(spotlight.id)}
                    >
                      {canRegisterSpotlight
                        ? ns
                          ? `${t.catalog.applyBtn} (${t.catalog.registerNearestBtn})`
                          : t.catalog.applyBtn
                        : t.catalog.detailsBtn}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onOpenStandings(spotlight.id)}
                      className="border-white/35 bg-white/15 text-white hover:bg-white/25 hover:border-white/60"
                    >
                      <Trophy className="h-3.5 w-3.5 text-[#FF5F00]" />
                      {t.catalog.standingsBtn}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })() : (
            <div className="rounded-[20px] border border-white/40 dark:border-white/20 bg-white/30 dark:bg-white/8 p-8 text-sm text-muted-foreground">
              {t.catalog.loadingSpotlight}
            </div>
          )}
        </Card>

        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Weather Widget for Selected / Hovered Event */}
          <Card interactive className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-medium text-muted-foreground">
                  {t.catalog.weatherAtVenue}
                </div>
                <div className="mt-1 font-display text-lg font-bold text-foreground truncate">
                  {activeWeatherEvent ? getCityName(activeWeatherEvent) : '—'}
                </div>
                {activeWeatherEvent && (
                  <div className="mt-0.5 text-xs text-muted-foreground truncate">
                    {activeWeatherEvent.title}
                  </div>
                )}
              </div>

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/60 dark:border-white/25 bg-white/55 dark:bg-white/12">
                {weatherKind === 'sun' ? (
                  <Sun className="h-6 w-6 text-[#FF5F00]" />
                ) : weatherKind === 'rain' ? (
                  <CloudRain className="h-6 w-6 text-brand" />
                ) : weatherKind === 'snow' ? (
                  <CloudSnow className="h-6 w-6 text-foreground" />
                ) : weatherKind === 'fog' ? (
                  <CloudFog className="h-6 w-6 text-muted-foreground" />
                ) : (
                  <Cloud className="h-6 w-6 text-brand" />
                )}
              </div>
            </div>

            <div className="flex items-end justify-between gap-3 border-t border-slate-900/10 dark:border-white/15 pt-4">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-4xl font-extrabold text-foreground tabular-nums">
                  {weather ? `${weather.temp > 0 ? '+' : ''}${weather.temp}°` : '—'}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  {weatherLabel}
                </span>
              </div>

              {weather && (
                <div className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                  <Wind className="h-3.5 w-3.5 text-brand" />
                  {weather.windSpeed} {t.catalog.windUnit}
                </div>
              )}
            </div>
          </Card>

          {/* Quick Links Widget */}
          <Card interactive className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="text-xs font-semibold text-foreground">
              {t.catalog.quickLinks}
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenStandings(spotlight?.id || 1)}
                className="flex items-center justify-between gap-2 rounded-2xl border border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/10 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-white/75 dark:hover:bg-white/20 cursor-pointer"
              >
                <span className="inline-flex min-w-0 items-center gap-2.5">
                  <Trophy className="h-4 w-4 shrink-0 text-brand" />
                  <span className="truncate">{t.catalog.allStandingsLink}</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode(displayMode === 'map' ? 'list' : 'map')}
                className="flex items-center justify-between gap-2 rounded-2xl border border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/10 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-white/75 dark:hover:bg-white/20 cursor-pointer"
              >
                <span className="inline-flex min-w-0 items-center gap-2.5">
                  <Compass className="h-4 w-4 shrink-0 text-brand" />
                  <span className="truncate">
                    {displayMode === 'map'
                      ? t.catalog.showFeedLink
                      : t.catalog.showMapLink}
                  </span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </button>
              <button
                type="button"
                onClick={onOpenCabinet}
                className="flex items-center justify-between gap-2 rounded-2xl border border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/10 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-white/75 dark:hover:bg-white/20 cursor-pointer"
              >
                <span className="inline-flex min-w-0 items-center gap-2.5">
                  <User className="h-4 w-4 shrink-0 text-brand" />
                  <span className="truncate">{t.catalog.cabinetLink}</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </button>
            </div>
          </Card>
        </div>
      </section>

      {/* Filter Bar */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 flex-1 min-w-0">
            <div className="sm:col-span-12 lg:col-span-5 relative min-w-0">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t.catalog.searchPlaceholder}
                className="min-h-[42px] pl-10"
              />
            </div>
            <div className="sm:col-span-6 lg:col-span-3 relative min-w-0">
              <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Select
                aria-label={t.catalog.countryFilterAria}
                value={countryId}
                onChange={(e) => {
                  setCountryId(e.target.value);
                  setCityId('');
                }}
                className="min-h-[42px] pl-10"
              >
                <option value="">{t.catalog.allCountries}</option>
                {countries.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getCountryName(c)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-6 lg:col-span-4 min-w-0">
              <CityAutocomplete
                mode="filter"
                countryId={countryId}
                selectedCityId={cityId}
                cities={cities}
                placeholder={t.catalog.citySearchPlaceholder}
                onFilterChange={({cityId: nextCityId, queryFallback}) => {
                  setCityId(nextCityId);
                  if (queryFallback !== undefined) {
                    onSearchChange(queryFallback);
                  }
                }}
              />
            </div>
          </div>

          <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex self-start lg:self-auto shrink-0 rounded-full">
            <TabsTrigger
              active={displayMode === 'list'}
              onClick={() => setDisplayMode('list')}
              className="rounded-full"
            >
              <List className="h-4 w-4" />
              {t.catalog.feedTab}
            </TabsTrigger>
            <TabsTrigger
              active={displayMode === 'map'}
              onClick={() => setDisplayMode('map')}
              className="rounded-full"
            >
              <MapIcon className="h-4 w-4" />
              {t.catalog.mapTab}
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/10 dark:border-white/15 pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {formatButtons.map((btn) => (
              <Button
                key={btn.id}
                type="button"
                size="sm"
                variant={format === btn.id ? 'default' : 'outline'}
                onClick={() => setFormat(btn.id)}
              >
                {btn.label}
              </Button>
            ))}
          </div>
          {(countryId || cityId || format !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setCountryId('');
                setCityId('');
                setFormat('all');
                onSearchChange('');
              }}
              className="text-xs font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap"
            >
              {t.catalog.resetFilters}
            </button>
          )}
        </div>
      </Card>

      {/* Catalog Body: Cards Feed or City Map */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="h-96 p-5 animate-pulse">
              <div className="h-44 rounded-[20px] bg-slate-900/10 dark:bg-white/10" />
              <div className="mt-4 h-5 w-3/4 rounded bg-slate-900/10 dark:bg-white/10" />
              <div className="mt-2 h-4 w-1/2 rounded bg-slate-900/10 dark:bg-white/10" />
            </Card>
          ))}
        </div>
      ) : error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : events.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-base font-semibold text-foreground">
            {t.catalog.emptyTitle}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{t.catalog.emptyDesc}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => {
              setCountryId('');
              setCityId('');
              setFormat('all');
              onSearchChange('');
            }}
          >
            {t.catalog.resetFilters}
          </Button>
        </Card>
      ) : displayMode === 'map' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-8 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-foreground">
                  {t.catalog.mapTitle}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {t.catalog.mapSubtitle}
                </p>
              </div>
              <span className="text-xs font-mono text-brand tabular-nums shrink-0">
                {t.catalog.mapPoints}: {liveMetrics.citiesCount}
              </span>
            </div>
            <Suspense
              fallback={
                <div className="flex h-[520px] items-center justify-center rounded-2xl border border-border/60 text-sm text-muted-foreground">
                  {t.loadingApp}
                </div>
              }
            >
              <YandexCityMap
                events={events}
                hoveredEventId={hoveredMapEventId}
                onHoverEvent={(ev) => {
                  setHoveredMapEventId(ev ? ev.id : null);
                  if (ev) setSelectedWeatherEvent(ev);
                }}
                onSelectEvent={onSelectEvent}
                isDark={isDark}
              />
            </Suspense>
          </Card>

          <div className="lg:col-span-4 space-y-3 lg:max-h-[600px] lg:overflow-y-auto lg:pr-1">
            {events.map((ev) => {
              const active = hoveredMapEventId === ev.id;
              const evLifecycle = getEventLifecycleState(
                ev,
                ev.nearest_stage ? [ev.nearest_stage] : [],
              );
              const ns = ev.nearest_stage;
              const nsLifecycle = ns ? getStageLifecycleState(ns, ev) : null;
              const regWindow = nsLifecycle?.registration || evLifecycle.registration;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onMouseEnter={() => {
                    setHoveredMapEventId(ev.id);
                    setSelectedWeatherEvent(ev);
                  }}
                  onMouseLeave={() => setHoveredMapEventId(null)}
                  onClick={() => onSelectEvent(ev.id)}
                  className={`w-full text-left rounded-[24px] border p-4 backdrop-blur-2xl liquid-glass transition-all duration-200 cursor-pointer ${
                    active
                      ? 'scale-[1.01] border-primary bg-white/80 dark:bg-white/22'
                      : 'border-white/60 dark:border-white/28 bg-white/55 dark:bg-white/12 hover:scale-[1.01]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {getCityName(ev)} · {getFormatLabel(ev.format)}
                    </span>
                    <LifecycleBadge phase={evLifecycle.phase} kind="event" />
                  </div>
                  <div className="mt-1 text-sm font-bold text-foreground">{ev.title}</div>
                  {ns && nsLifecycle && (() => {
                    const timeWin = formatStageTimeWindow(ns.start_time, ns.end_time);
                    return (
                      <div className="mt-1.5 rounded-xl border border-brand/30 bg-brand/8 px-2.5 py-1.5 text-[11px] text-foreground">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-brand truncate">
                            {t.catalog.nearestStageLabel}: {ns.title}
                          </span>
                          <LifecycleBadge phase={nsLifecycle.phase} kind="stage" />
                        </div>
                        {(ns.start_date || timeWin) && (
                          <div className="font-mono text-muted-foreground tabular-nums mt-0.5">
                            {ns.start_date ? formatDate(ns.start_date) : ''}
                            {ns.start_date && timeWin ? ' · ' : ''}
                            {timeWin || ''}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  {(ev.nearest_stage?.venue_address || ev.venue_address) && (
                    <div className="mt-1 text-xs text-muted-foreground truncate">
                      {ev.nearest_stage?.venue_address || ev.venue_address}
                    </div>
                  )}
                  <div className="mt-1.5 text-xs font-mono text-muted-foreground tabular-nums">
                    {regWindow.effectiveRegStart && regWindow.effectiveDeadline
                      ? `${t.lifecycle.regOpensPrefix} ${formatDate(regWindow.effectiveRegStart)} ${t.lifecycle.regClosesPrefix} ${formatDate(regWindow.effectiveDeadline)}`
                      : `${t.catalog.deadlineUntil} ${formatDate(ev.nearest_stage?.application_deadline || ev.application_deadline)}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((ev, idx) => {
            const evLifecycle = getEventLifecycleState(
              ev,
              ev.nearest_stage ? [ev.nearest_stage] : [],
            );
            const ns = ev.nearest_stage;
            const nsLifecycle = ns ? getStageLifecycleState(ns, ev) : null;
            const canApplyCard = ns
              ? Boolean(nsLifecycle?.registration.isOpen)
              : evLifecycle.registration.isOpen;
            const regInfo = nsLifecycle?.registration || evLifecycle.registration;
            return (
              <div
                key={ev.id}
                className="feed-card-item h-full animate-ios-card"
                style={{animationDelay: `${Math.min(idx, 8) * 32}ms`}}
                onMouseEnter={() => setSelectedWeatherEvent(ev)}
              >
                <Card
                  interactive
                  className="group relative flex h-full flex-col overflow-hidden"
                >
                  <div
                    className={`relative w-full bg-[#141517] overflow-hidden ${
                      ev.image_mobile_url ? 'aspect-[4/3] sm:aspect-[16/9]' : 'aspect-[16/9]'
                    }`}
                  >
                    {ev.image_url || ev.image_mobile_url ? (
                      <>
                        <picture className="contents">
                          {ev.image_mobile_url && (
                            <source
                              media="(max-width: 639px)"
                              srcSet={ev.image_mobile_url}
                            />
                          )}
                          <img
                            src={ev.image_url || ev.image_mobile_url || ''}
                            alt={ev.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </picture>
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121316]/80 via-[#121316]/20 to-transparent" />
                      </>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-mono text-slate-300">
                        {getFormatLabel(ev.format)}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>{getFormatLabel(ev.format)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-foreground">
                          <MapPin className="h-3 w-3 text-brand" />
                          {getCityName(ev)},{' '}
                          {getCountryName({
                            iso: ev.country_iso,
                            name_ru: ev.country_name,
                            name_en: ev.country_name_en,
                          })}
                        </span>
                      </div>
                      <LifecycleBadge phase={evLifecycle.phase} kind="event" />
                    </div>

                    <h2 className="mt-2 font-display text-lg font-bold leading-snug text-foreground">
                      {ev.title}
                    </h2>

                    {ev.venue_address && (
                      <div className="mt-1 text-xs font-medium text-foreground/80 truncate">
                        {ev.venue_address}
                      </div>
                    )}

                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground leading-relaxed">
                      {ev.description}
                    </p>

                    {ns && nsLifecycle && (() => {
                      const timeWin = formatStageTimeWindow(ns.start_time, ns.end_time);
                      return (
                        <div className="mt-3 rounded-xl border border-brand/30 bg-brand/8 px-3 py-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-brand">
                              {t.catalog.nearestStageLabel}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <LifecycleBadge phase={nsLifecycle.phase} kind="stage" />
                              {typeof ev.stages_count === 'number' && ev.stages_count > 0 && (
                                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                  {t.catalog.stageCountPrefix} {ev.stages_count}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="mt-0.5 font-semibold text-foreground truncate">
                            {ns.title}
                          </div>
                          {(ns.start_date || timeWin) && (
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                              {ns.start_date && (
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="h-3 w-3 text-brand" />
                                  {formatDate(ns.start_date)}
                                </span>
                              )}
                              {timeWin && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3 text-brand" />
                                  {timeWin}
                                </span>
                              )}
                            </div>
                          )}
                          {ns.venue_address && (
                            <div className="mt-0.5 text-[11px] text-foreground/80 truncate">
                              {ns.venue_address}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    <div className="mt-auto pt-5">
                      {(regInfo.effectiveRegStart || regInfo.effectiveDeadline) && (
                        <div className="mb-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                          {regInfo.effectiveRegStart && regInfo.effectiveDeadline
                            ? `${t.lifecycle.regOpensPrefix} ${formatDate(regInfo.effectiveRegStart)} ${t.lifecycle.regClosesPrefix} ${formatDate(regInfo.effectiveDeadline)}`
                            : regInfo.effectiveRegStart
                              ? `${t.lifecycle.regOpensPrefix} ${formatDate(regInfo.effectiveRegStart)}`
                              : `${t.lifecycle.regOpenUntilPrefix} ${formatDate(regInfo.effectiveDeadline!)}`}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/10 dark:border-white/15 pt-3.5 text-xs text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                          {formatDate(ev.nearest_stage?.start_date || ev.start_date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          {ev.team_limit === 0
                            ? t.catalog.teamUnlimited
                            : `${t.catalog.teamUpTo} ${ev.team_limit}`}{' '}
                          · {t.catalog.appsCount}: {ev.applications_count ?? 0}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <Button
                          type="button"
                          variant={canApplyCard ? 'default' : 'secondary'}
                          onClick={() => onSelectEvent(ev.id)}
                          className="flex-1 min-h-[40px]"
                        >
                          {canApplyCard
                            ? ns
                              ? `${t.catalog.openAndApply} · ${t.catalog.registerNearestBtn}`
                              : t.catalog.openAndApply
                            : t.catalog.detailsBtn}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => onOpenStandings(ev.id)}
                          className="min-h-[40px]"
                        >
                          {t.catalog.tableShort}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
