import {
  AlertCircle,
  ArrowLeft,
  Cloud,
  CloudFog,
  CloudRain,
  CloudSnow,
  Gavel,
  MapPin,
  Settings,
  Sun,
  Trophy,
  Users,
  Wind,
} from 'lucide-react';
import {motion} from 'motion/react';
import React, {useEffect, useState} from 'react';
import {
  APP_STATUS_LABELS,
  FORMAT_LABELS,
  formatDateRu,
  METRIC_LABELS,
} from '../i18n/ru';
import {apiRequest} from '../lib/api';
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
  const [event, setEvent] = useState<EventItem | null>(null);
  const [stages, setStages] = useState<StageItem[]>([]);
  const [fields, setFields] = useState<FormFieldItem[]>([]);
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [access, setAccess] = useState<EffectiveAccess | null>(null);
  const [weather, setWeather] = useState<{temp: number; windSpeed: number; weatherCode: number} | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);

  const loadDetail = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      apiRequest<{
        event: EventItem;
        stages: StageItem[];
        fields: FormFieldItem[];
        teams: TeamSummary[];
        myAccess: EffectiveAccess;
      }>(`/events/${eventId}`),
      apiRequest<EffectiveAccess>(`/events/${eventId}/my-access`),
    ])
      .then(([detail, myAccess]) => {
        setEvent(detail.event);
        setStages(detail.stages);
        setFields(detail.fields);
        setTeams(detail.teams);
        setAccess(myAccess);
      })
      .catch((err) => setError(err.message || 'Не удалось загрузить мероприятие'))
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
        <AlertDescription>{error || 'Мероприятие не найдено'}</AlertDescription>
      </Alert>
    );
  }

  return (
    <motion.div
      initial={{opacity: 0, y: 6}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.16}}
      className="space-y-8"
    >
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-brand transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Вернуться в каталог
      </button>

      {/* Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 relative overflow-hidden rounded-[28px] border border-white/65 dark:border-white/30 bg-[#141517] min-h-[280px] liquid-glass">
          {event.image_url ? (
            <>
              <img
                src={event.image_url}
                alt={event.title}
                referrerPolicy="no-referrer"
                className="h-72 sm:h-80 lg:h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121316]/90 via-[#121316]/30 to-transparent" />
            </>
          ) : (
            <div className="flex h-full min-h-[260px] w-full items-center justify-center font-mono text-xs text-slate-300">
              {FORMAT_LABELS[event.format]}
            </div>
          )}

          {weather && (
            <div className="pointer-events-none absolute top-4 right-4 inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#121316]/75 px-3.5 py-1.5 text-xs text-white backdrop-blur-xl">
              {weather.weatherCode <= 1 ? (
                <Sun className="h-3.5 w-3.5 text-[#FF5F00]" />
              ) : weather.weatherCode === 45 || weather.weatherCode === 48 ? (
                <CloudFog className="h-3.5 w-3.5 text-slate-300" />
              ) : (weather.weatherCode >= 71 && weather.weatherCode <= 77) ||
                weather.weatherCode >= 85 ? (
                <CloudSnow className="h-3.5 w-3.5 text-slate-100" />
              ) : weather.weatherCode >= 51 ? (
                <CloudRain className="h-3.5 w-3.5 text-[#FF6E1A]" />
              ) : (
                <Cloud className="h-3.5 w-3.5 text-slate-200" />
              )}
              <span className="font-mono font-bold tabular-nums">
                {weather.temp > 0 ? '+' : ''}
                {weather.temp}°
              </span>
              <span className="text-slate-300 inline-flex items-center gap-1 font-mono tabular-nums">
                <Wind className="h-3 w-3 text-[#FF6E1A]" />
                {weather.windSpeed} м/с
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0 text-xs text-slate-100">
              <div className="font-semibold text-[#FF6E1A]">
                {FORMAT_LABELS[event.format]}
              </div>
              <div className="mt-0.5 font-medium">
                {event.city_name}, {event.country_name}
              </div>
            </div>
            <div className="text-left sm:text-right font-mono text-xs text-white tabular-nums">
              <div>
                {formatDateRu(event.start_date)} — {formatDateRu(event.end_date)}
              </div>
              <div className="mt-0.5 text-slate-300">
                Команды до {event.team_limit} чел.
              </div>
            </div>
          </div>
        </div>

        <Card variant="matte" className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-7">
          <div>
            <div className="font-mono text-xs text-brand">
              {FORMAT_LABELS[event.format]} · {event.city_name}, {event.country_name}
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-[1.65rem] font-extrabold leading-tight tracking-tight text-foreground [text-wrap:balance]">
              {event.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {event.description}
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-y-3.5 gap-x-4 border-t border-border pt-4 text-xs">
              <div>
                <dt className="text-muted-foreground">Даты проведения</dt>
                <dd className="mt-0.5 font-semibold font-mono text-foreground tabular-nums">
                  {formatDateRu(event.start_date)} — {formatDateRu(event.end_date)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Приём заявок до</dt>
                <dd className="mt-0.5 font-semibold font-mono text-foreground tabular-nums">
                  {formatDateRu(event.application_deadline)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Лимит команды</dt>
                <dd className="mt-0.5 font-semibold font-mono text-foreground tabular-nums">
                  До {event.team_limit} чел.
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Принятие заявок</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {event.auto_accept ? 'Автоматическое' : 'Модерация организатора'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Участие персонала</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {event.allow_staff_participation ? 'Разрешено' : 'Запрещено'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Организатор</dt>
                <dd className="mt-0.5 font-semibold text-foreground truncate">
                  {event.organizer_name}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 space-y-3 border-t border-border pt-5">
            {access?.staffConflictBlocked && (
              <Alert variant="warning" className="text-xs p-3">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-brand" />
                <AlertDescription>
                  У вас есть staff-роль в этом мероприятии ({access.staffRoles.join(', ')}). Подача заявки заблокирована настройкой мероприятия (allow_staff_participation = false).
                </AlertDescription>
              </Alert>
            )}

            {access?.myApplication ? (
              <div className="rounded-2xl border border-white/60 dark:border-white/25 bg-white/50 dark:bg-white/10 p-4 text-xs text-foreground backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-muted-foreground">
                    Заявка #{access.myApplication.id}
                  </span>
                  <span className="font-semibold text-brand">
                    {APP_STATUS_LABELS[access.myApplication.status]}
                  </span>
                </div>
                {access.myApplication.team_name && (
                  <div className="mt-1 font-medium text-foreground">
                    Команда: «{access.myApplication.team_name}»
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
                Подать заявку на участие
              </Button>
            )}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenStandings(event.id)}
                className="flex-1 min-h-[42px]"
              >
                <Trophy className="h-4 w-4 text-brand" />
                Таблицы и итоги
              </Button>
              {access?.canJudge && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenJudging(event.id)}
                  className="min-h-[42px]"
                >
                  <Gavel className="h-4 w-4" />
                  Судейство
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
                  Управление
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
              Этапы мероприятия
            </h2>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              Всего: {stages.length}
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
                      Метрика: {METRIC_LABELS[st.metric_type]} · Судей: {st.judges_count}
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
                    ? 'Таблица опубликована'
                    : st.status === 'active'
                      ? 'Идёт этап'
                      : 'Запланирован'}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="framed" className="lg:col-span-5 p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-foreground">
              Команды ({teams.length})
            </h2>
            <span className="text-xs text-muted-foreground inline-flex items-center gap-1 shrink-0">
              <MapPin className="h-3.5 w-3.5 text-brand" />
              {event.city_name}
            </span>
          </div>
          {teams.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Пока нет сформированных команд. Укажите название команды при подаче заявки.
            </p>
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
                      Капитан: {tm.captain_name}
                    </div>
                  </div>
                  <div className="shrink-0 text-xs font-mono text-foreground/80 tabular-nums inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    {tm.members_count}/{event.team_limit}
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
    </motion.div>
  );
};
