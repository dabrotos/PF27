import {
  ArrowUpRight,
  Calendar,
  Cloud,
  CloudFog,
  CloudRain,
  CloudSnow,
  Compass,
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
import {motion} from 'motion/react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {FORMAT_LABELS, formatDateRu} from '../i18n/ru';
import {apiRequest} from '../lib/api';
import type {DictionaryCity, DictionaryCountry, EventItem} from '../types';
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

function describeWeatherCode(
  code: number,
): {label: string; kind: 'sun' | 'cloud' | 'rain' | 'snow' | 'fog'} {
  if (code === 0 || code === 1) return {label: 'Ясно', kind: 'sun'};
  if (code === 2 || code === 3) return {label: 'Облачно', kind: 'cloud'};
  if (code === 45 || code === 48) return {label: 'Туман', kind: 'fog'};
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) {
    return {label: 'Осадки', kind: 'rain'};
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {label: 'Снег', kind: 'snow'};
  }
  return {label: 'Переменно', kind: 'cloud'};
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  onSelectEvent,
  onOpenStandings,
  onOpenCabinet,
  searchQuery,
  onSearchChange,
  isDark = true,
}) => {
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
      apiRequest<{items: EventItem[]}>('/events'),
    ])
      .then(([co, ci, evRes]) => {
        setCountries(co.items);
        setCities(ci.items);
        setAllEvents(evRes.items);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (countryId) params.set('country_id', countryId);
    if (cityId) params.set('city_id', cityId);
    if (format && format !== 'all') params.set('format', format);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());

    apiRequest<{items: EventItem[]}>(`/events?${params.toString()}`)
      .then((res) => setEvents(res.items))
      .catch((err) => setError(err.message || 'Не удалось загрузить каталог'))
      .finally(() => setLoading(false));
  }, [countryId, cityId, format, searchQuery]);

  const filteredCities = useMemo(() => {
    if (!countryId) return cities;
    return cities.filter((c) => String(c.country_id) === countryId);
  }, [cities, countryId]);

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
    {id: 'all', label: 'Все форматы'},
    {id: 'car_audio', label: 'Автозвук'},
    {id: 'sport', label: 'Автоспорт'},
    {id: 'city_quest', label: 'Квесты'},
    {id: 'tuning_expo', label: 'Выставки'},
    {id: 'quiz', label: 'Квизы'},
  ];

  const projectCoord = (lat: number, lng: number) => {
    const x = Math.max(8, Math.min(90, ((lng - 24) / (82 - 24)) * 82 + 8));
    const y = Math.max(12, Math.min(86, ((62 - lat) / (62 - 38)) * 74 + 12));
    return {x, y};
  };

  const weatherMeta = weather ? describeWeatherCode(weather.weatherCode) : null;

  return (
    <div className="space-y-8">
      {/* Asymmetric Bento Grid Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 8 cols: PlaceFest Header + Most Popular Upcoming Event Banner */}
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
                <div className="text-muted-foreground">Событий</div>
                <div className="font-mono text-lg font-bold text-foreground tabular-nums">
                  {loading ? '—' : liveMetrics.eventsCount}
                </div>
              </div>
              <div className="border-l border-slate-900/12 dark:border-white/20 pl-4 sm:pl-5">
                <div className="text-muted-foreground">Городов</div>
                <div className="font-mono text-lg font-bold text-foreground tabular-nums">
                  {loading ? '—' : liveMetrics.citiesCount}
                </div>
              </div>
              <div className="border-l border-slate-900/12 dark:border-white/20 pl-4 sm:pl-5">
                <div className="text-muted-foreground">Заявок</div>
                <div className="font-mono text-lg font-bold text-brand tabular-nums">
                  {loading ? '—' : liveMetrics.appsCount}
                </div>
              </div>
            </div>
          </div>

          {spotlight ? (
            <div
              onMouseEnter={() => setSelectedWeatherEvent(spotlight)}
              className="relative overflow-hidden rounded-[20px] border border-white/40 dark:border-white/22 bg-[#141517] min-h-[260px] sm:min-h-[300px] flex flex-col justify-end"
            >
              {spotlight.image_url && (
                <>
                  <img
                    src={spotlight.image_url}
                    alt={spotlight.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121316]/92 via-[#121316]/45 to-[#121316]/15" />
                </>
              )}

              <div className="relative z-10 p-5 sm:p-6 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                  <span className="font-medium">
                    Популярное грядущее · {FORMAT_LABELS[spotlight.format]} · {spotlight.city_name}
                  </span>
                  <span className="font-mono font-semibold text-[#FF6E1A] tabular-nums">
                    Заявок: {spotlight.applications_count ?? 0} · {formatDateRu(spotlight.start_date)}
                  </span>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white [text-wrap:balance]">
                  {spotlight.title}
                </h2>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button
                    type="button"
                    variant="default"
                    onClick={() => onSelectEvent(spotlight.id)}
                  >
                    Подать заявку
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenStandings(spotlight.id)}
                    className="border-white/35 bg-white/15 text-white hover:bg-white/25 hover:border-white/60"
                  >
                    <Trophy className="h-3.5 w-3.5 text-[#FF5F00]" />
                    Таблица итогов
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-[20px] border border-white/40 dark:border-white/20 bg-white/30 dark:bg-white/8 p-8 text-sm text-muted-foreground">
              Загрузка главного события...
            </div>
          )}
        </Card>

        {/* Right 4 cols: Bento Widgets Column (Live Event Weather + Quick Links) */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Weather Widget for Selected / Hovered Event */}
          <Card interactive className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-medium text-muted-foreground">
                  Погода на площадке
                </div>
                <div className="mt-1 font-display text-lg font-bold text-foreground truncate">
                  {activeWeatherEvent?.city_name || 'Казань'}
                </div>
                {activeWeatherEvent && (
                  <div className="mt-0.5 text-xs text-muted-foreground truncate">
                    {activeWeatherEvent.title}
                  </div>
                )}
              </div>

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/60 dark:border-white/25 bg-white/55 dark:bg-white/12">
                {weatherMeta?.kind === 'sun' ? (
                  <Sun className="h-6 w-6 text-[#FF5F00]" />
                ) : weatherMeta?.kind === 'rain' ? (
                  <CloudRain className="h-6 w-6 text-brand" />
                ) : weatherMeta?.kind === 'snow' ? (
                  <CloudSnow className="h-6 w-6 text-foreground" />
                ) : weatherMeta?.kind === 'fog' ? (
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
                  {weatherMeta ? weatherMeta.label : 'Загрузка...'}
                </span>
              </div>

              {weather && (
                <div className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                  <Wind className="h-3.5 w-3.5 text-brand" />
                  {weather.windSpeed} м/с
                </div>
              )}
            </div>
          </Card>

          {/* Quick Links Widget */}
          <Card interactive className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="text-xs font-semibold text-foreground">
              Быстрые ссылки
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenStandings(spotlight?.id || 1)}
                className="flex items-center justify-between gap-2 rounded-2xl border border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/10 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-white/75 dark:hover:bg-white/20 cursor-pointer"
              >
                <span className="inline-flex min-w-0 items-center gap-2.5">
                  <Trophy className="h-4 w-4 shrink-0 text-brand" />
                  <span className="truncate">Сводные таблицы и итоги</span>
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
                    {displayMode === 'map' ? 'Показать ленту событий' : 'Открыть карту городов'}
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
                  <span className="truncate">Личный кабинет и заявки</span>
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
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 flex-1">
            <div className="md:col-span-5 relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Поиск по названию, городу или формату..."
                className="min-h-[42px] pl-10"
              />
            </div>
            <div className="md:col-span-3">
              <Select
                aria-label="Фильтр по стране"
                value={countryId}
                onChange={(e) => {
                  setCountryId(e.target.value);
                  setCityId('');
                }}
                className="min-h-[42px]"
              >
                <option value="">Все страны</option>
                {countries.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ru}
                  </option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-4">
              <Select
                aria-label="Фильтр по городу"
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="min-h-[42px]"
              >
                <option value="">Все города</option>
                {filteredCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ru}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex self-start lg:self-auto shrink-0 rounded-full">
            <TabsTrigger
              active={displayMode === 'list'}
              onClick={() => setDisplayMode('list')}
              className="rounded-full"
            >
              <List className="h-4 w-4" />
              Лента
            </TabsTrigger>
            <TabsTrigger
              active={displayMode === 'map'}
              onClick={() => setDisplayMode('map')}
              className="rounded-full"
            >
              <MapIcon className="h-4 w-4" />
              Карта городов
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
              Сбросить фильтры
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
            По заданным фильтрам мероприятий не найдено
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Попробуйте сбросить фильтр города или выбрать другой формат.
          </p>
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
            Сбросить фильтры
          </Button>
        </Card>
      ) : displayMode === 'map' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-8 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  География проведения мероприятий
                </h2>
                <p className="text-xs text-muted-foreground">
                  Нажмите на координатную метку города, чтобы открыть карточку
                </p>
              </div>
              <span className="text-xs font-mono text-brand tabular-nums">
                Точек: {events.length}
              </span>
            </div>
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[20px] border border-white/50 dark:border-white/20 bg-slate-900/5 dark:bg-white/5">
              <svg viewBox="0 0 100 60" className="h-full w-full">
                {[15, 30, 45].map((y) => (
                  <line
                    key={`h-${y}`}
                    x1="0"
                    y1={y}
                    x2="100"
                    y2={y}
                    stroke={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20,21,23,0.14)'}
                    strokeDasharray="1.2 1.2"
                    strokeWidth="0.22"
                  />
                ))}
                {[20, 40, 60, 80].map((x) => (
                  <line
                    key={`v-${x}`}
                    x1={x}
                    y1="0"
                    x2={x}
                    y2="60"
                    stroke={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20,21,23,0.14)'}
                    strokeDasharray="1.2 1.2"
                    strokeWidth="0.22"
                  />
                ))}

                {events.map((ev, idx) => {
                  const pt = projectCoord(ev.lat, ev.lng);
                  const yScaled = (pt.y / 100) * 60;
                  const active = hoveredMapEventId === ev.id;
                  return (
                    <g
                      key={ev.id}
                      className="cursor-pointer"
                      onMouseEnter={() => {
                        setHoveredMapEventId(ev.id);
                        setSelectedWeatherEvent(ev);
                      }}
                      onMouseLeave={() => setHoveredMapEventId(null)}
                      onClick={() => onSelectEvent(ev.id)}
                    >
                      <circle
                        cx={pt.x}
                        cy={yScaled}
                        r={active ? 5.2 : 3.8}
                        fill="#FF5F00"
                        fillOpacity={active ? 0.2 : 0.08}
                        stroke="#FF5F00"
                        strokeOpacity={active ? 0.9 : 0.45}
                        strokeWidth="0.35"
                      />
                      <circle
                        cx={pt.x}
                        cy={yScaled}
                        r={active ? 2.3 : 1.9}
                        fill="#FF5F00"
                        stroke={isDark ? '#121316' : '#FFFFFF'}
                        strokeWidth="0.55"
                      />
                      <text
                        x={pt.x + 3.2}
                        y={yScaled + 0.9}
                        fontSize="2.4"
                        fontWeight="700"
                        fill={active ? (isDark ? '#FF6E1A' : '#C94900') : isDark ? '#F1F3F5' : '#141517'}
                      >
                        {String(idx + 1).padStart(2, '0')} · {ev.city_name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </Card>

          <div className="lg:col-span-4 space-y-3">
            {events.map((ev, idx) => {
              const active = hoveredMapEventId === ev.id;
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
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {ev.city_name} · {FORMAT_LABELS[ev.format]}
                    </span>
                    <span className="font-mono font-semibold text-brand">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-foreground">{ev.title}</div>
                  <div className="mt-1.5 text-xs font-mono text-muted-foreground tabular-nums">
                    {formatDateRu(ev.start_date)} · Заявок до {formatDateRu(ev.application_deadline)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((ev, index) => (
            <motion.div
              key={ev.id}
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.18, delay: Math.min(index * 0.03, 0.15)}}
              className="h-full"
              onMouseEnter={() => setSelectedWeatherEvent(ev)}
            >
              <Card
                interactive
                className="group relative flex h-full flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/9] w-full bg-[#141517] overflow-hidden">
                  {ev.image_url ? (
                    <>
                      <img
                        src={ev.image_url}
                        alt={ev.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121316]/80 via-[#121316]/20 to-transparent" />
                    </>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-mono text-slate-300">
                      {FORMAT_LABELS[ev.format]}
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span>{FORMAT_LABELS[ev.format] || ev.format}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-foreground">
                      <MapPin className="h-3 w-3 text-brand" />
                      {ev.city_name}, {ev.country_name}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold leading-snug text-foreground">
                    {ev.title}
                  </h2>

                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground leading-relaxed">
                    {ev.description}
                  </p>

                  <div className="mt-auto pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/10 dark:border-white/15 pt-3.5 text-xs text-muted-foreground tabular-nums">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        {formatDateRu(ev.start_date)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-muted-foreground" />
                        До {ev.team_limit} · Заявок: {ev.applications_count ?? 0}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="default"
                        onClick={() => onSelectEvent(ev.id)}
                        className="flex-1 min-h-[40px]"
                      >
                        Открыть и подать
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenStandings(ev.id)}
                        className="min-h-[40px]"
                      >
                        Таблица
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
