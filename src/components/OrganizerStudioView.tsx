import {
  Check,
  Mail,
  Plus,
  Send,
  Shield,
  Sliders,
  Trash2,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {
  APP_STATUS_LABELS,
  FIELD_TYPE_LABELS,
  FORMAT_LABELS,
  METRIC_LABELS,
  ROLE_LABELS,
} from '../i18n/ru';
import {ApiError, apiRequest} from '../lib/api';
import type {
  ApplicationRow,
  AuthUser,
  DictionaryCity,
  DictionaryCountry,
  EventItem,
  FormFieldItem,
  StageItem,
} from '../types';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Card} from './ui/card';
import {Input, Select, Textarea} from './ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import {TabsList, TabsTrigger} from './ui/tabs';

interface OrganizerStudioViewProps {
  user: AuthUser | null;
  initialEventId?: number | null;
  onOpenAuth: () => void;
  onOpenJudging: (eventId: number) => void;
  onOpenStandings: (eventId: number) => void;
}

interface StaffItem {
  id: number;
  user_id: number;
  role_code: string;
  name_ru: string;
  email: string;
  full_name: string;
}

const labelCls = 'block text-xs font-semibold text-foreground/85 mb-1';

export const OrganizerStudioView: React.FC<OrganizerStudioViewProps> = ({
  user,
  initialEventId,
  onOpenAuth,
  onOpenJudging,
  onOpenStandings,
}) => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(
    initialEventId || null,
  );
  const [activeSubTab, setActiveSubTab] = useState<
    'settings' | 'fields' | 'stages' | 'applications' | 'staff' | 'season' | 'broadcast'
  >('settings');
  const [creatingNew, setCreatingNew] = useState(false);

  const [countries, setCountries] = useState<DictionaryCountry[]>([]);
  const [cities, setCities] = useState<DictionaryCity[]>([]);

  const [eventDetail, setEventDetail] = useState<EventItem | null>(null);
  const [fields, setFields] = useState<FormFieldItem[]>([]);
  const [stages, setStages] = useState<StageItem[]>([]);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [staff, setStaff] = useState<StaffItem[]>([]);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newFormat, setNewFormat] = useState('sport');
  const [newCountryId, setNewCountryId] = useState(1);
  const [newCityId, setNewCityId] = useState(1);
  const [newStart, setNewStart] = useState('2027-08-15');
  const [newEnd, setNewEnd] = useState('2027-08-16');
  const [newDeadline, setNewDeadline] = useState('2027-08-10');
  const [newTeamLimit, setNewTeamLimit] = useState(4);
  const [newAutoAccept, setNewAutoAccept] = useState(false);
  const [newAllowStaff, setNewAllowStaff] = useState(false);
  const [newInviteOnly, setNewInviteOnly] = useState(false);

  const [fLabel, setFLabel] = useState('');
  const [fType, setFType] = useState('text');
  const [fRequired, setFRequired] = useState(true);
  const [fOptions, setFOptions] = useState('');
  const [fMin, setFMin] = useState('');
  const [fMax, setFMax] = useState('');
  const [fDependsKey, setFDependsKey] = useState('');
  const [fDependsVal, setFDependsVal] = useState('');

  const [stTitle, setStTitle] = useState('');
  const [stMetric, setStMetric] = useState('points');
  const [stJudges, setStJudges] = useState(1);

  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<'event_admin' | 'judge' | 'observer'>('judge');

  const [ruleName, setRuleName] = useState('Правило сезона v2');
  const [ruleMode, setRuleMode] = useState<'sum' | 'average' | 'best_n' | 'drop_worst' | 'formula'>('sum');
  const [ruleBestN, setRuleBestN] = useState(2);
  const [ruleBonusAll, setRuleBonusAll] = useState(5);
  const [ruleFormula, setRuleFormula] = useState('s1 + s2 + bonus');
  const [rulePreview, setRulePreview] = useState<Array<{
    participant_name: string;
    team_name: string | null;
    score: number;
    place: number;
    is_tie: boolean;
  }> | null>(null);

  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const loadManagedEvents = () => {
    if (!user) return;
    apiRequest<{items: EventItem[]}>('/events?mine=1')
      .then((res) => {
        setEvents(res.items);
        if (initialEventId && res.items.some((e) => e.id === initialEventId)) {
          setSelectedEventId(initialEventId);
        } else if (!selectedEventId && res.items.length > 0) {
          setSelectedEventId(res.items[0].id);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadManagedEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, initialEventId]);

  const loadSelectedEvent = (id: number) => {
    Promise.all([
      apiRequest<{event: EventItem; stages: StageItem[]; fields: FormFieldItem[]}>(`/events/${id}`),
      apiRequest<{items: ApplicationRow[]}>(`/events/${id}/applications`).catch(() => ({items: []})),
      apiRequest<{items: StaffItem[]}>(`/events/${id}/staff`).catch(() => ({items: []})),
    ])
      .then(([evRes, appsRes, staffRes]) => {
        setEventDetail(evRes.event);
        setStages(evRes.stages);
        setFields(evRes.fields);
        setApplications(appsRes.items);
        setStaff(staffRes.items);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (selectedEventId && !creatingNew) {
      loadSelectedEvent(selectedEventId);
    }
  }, [selectedEventId, creatingNew]);

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">Кабинет организатора</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Авторизуйтесь, чтобы создавать мероприятия, настраивать конструктор заявок, этапы и права доступа.
        </p>
        <Button type="button" size="lg" onClick={onOpenAuth} className="mt-5">
          Войти в систему
        </Button>
      </Card>
    );
  }

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{id: number}>('/events', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          description: newDesc,
          format: newFormat,
          countryId: newCountryId,
          cityId: newCityId,
          startDate: newStart,
          endDate: newEnd,
          applicationDeadline: newDeadline,
          teamLimit: newTeamLimit,
          autoAccept: newAutoAccept,
          allowStaffParticipation: newAllowStaff,
          inviteOnly: newInviteOnly,
        }),
      });
      setCreatingNew(false);
      setNewTitle('');
      setNewDesc('');
      setFeedback('Мероприятие создано. Вы назначены администратором этого мероприятия.');
      loadManagedEvents();
      setSelectedEventId(res.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка создания мероприятия');
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventDetail) return;
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/events/${eventDetail.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: eventDetail.title,
          description: eventDetail.description,
          teamLimit: eventDetail.team_limit,
          autoAccept: Boolean(eventDetail.auto_accept),
          allowStaffParticipation: Boolean(eventDetail.allow_staff_participation),
          inviteOnly: Boolean(eventDetail.invite_only),
          applicationDeadline: eventDetail.application_deadline,
        }),
      });
      setFeedback('Настройки мероприятия сохранены');
      loadManagedEvents();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка сохранения');
    }
  };

  const handleAddField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventDetail) return;
    setError(null);
    try {
      const validationRule: Record<string, unknown> = {};
      if (fMin) validationRule.min = Number(fMin);
      if (fMax) validationRule.max = Number(fMax);
      await apiRequest(`/events/${eventDetail.id}/fields`, {
        method: 'POST',
        body: JSON.stringify({
          label: fLabel,
          type: fType,
          required: fRequired,
          options: fOptions
            ? fOptions.split(',').map((s) => s.trim()).filter(Boolean)
            : undefined,
          validationRule: Object.keys(validationRule).length > 0 ? validationRule : undefined,
          fieldOrder: fields.length + 1,
          dependsOnKey: fDependsKey || undefined,
          dependsOnValue: fDependsVal || undefined,
        }),
      });
      setFLabel('');
      setFOptions('');
      setFMin('');
      setFMax('');
      setFeedback('Поле добавлено в конструктор заявки');
      loadSelectedEvent(eventDetail.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка добавления поля');
    }
  };

  const handleDeleteField = async (fieldId: number) => {
    if (!eventDetail) return;
    await apiRequest(`/events/${eventDetail.id}/fields/${fieldId}`, {method: 'DELETE'});
    loadSelectedEvent(eventDetail.id);
  };

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventDetail) return;
    setError(null);
    try {
      await apiRequest(`/events/${eventDetail.id}/stages`, {
        method: 'POST',
        body: JSON.stringify({
          title: stTitle,
          metricType: stMetric,
          judgesCount: stJudges,
        }),
      });
      setStTitle('');
      setFeedback('Этап добавлен');
      loadSelectedEvent(eventDetail.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка создания этапа');
    }
  };

  const handleReviewApp = async (appId: number, status: 'accepted' | 'rejected') => {
    if (!eventDetail) return;
    setError(null);
    try {
      await apiRequest(`/applications/${appId}/review`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          rejectionReason: status === 'rejected' ? 'Отклонено организатором' : undefined,
        }),
      });
      setFeedback(status === 'accepted' ? 'Заявка принята' : 'Заявка отклонена');
      loadSelectedEvent(eventDetail.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка модерации заявки');
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventDetail) return;
    setError(null);
    try {
      await apiRequest(`/events/${eventDetail.id}/staff`, {
        method: 'POST',
        body: JSON.stringify({email: staffEmail, roleCode: staffRole}),
      });
      setStaffEmail('');
      setFeedback('Доступ выдан. Пользователю отправлено уведомление.');
      loadSelectedEvent(eventDetail.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка выдачи доступа');
    }
  };

  const handleRemoveStaff = async (roleId: number) => {
    if (!eventDetail) return;
    await apiRequest(`/events/${eventDetail.id}/staff/${roleId}`, {method: 'DELETE'});
    loadSelectedEvent(eventDetail.id);
  };

  const handleSeasonRule = async (previewOnly: boolean) => {
    if (!eventDetail) return;
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{
        version?: number;
        standings: Array<{
          participant_name: string;
          team_name: string | null;
          score: number;
          place: number;
          is_tie: boolean;
        }>;
      }>(`/events/${eventDetail.id}/season-rules`, {
        method: 'POST',
        body: JSON.stringify({
          name: ruleName,
          previewOnly,
          ruleDefinition: {
            mode: ruleMode,
            bestN: ruleBestN,
            allStagesBonus: ruleBonusAll,
            formula: ruleMode === 'formula' ? ruleFormula : undefined,
          },
        }),
      });
      setRulePreview(res.standings);
      if (!previewOnly) {
        setFeedback(`Сохранена версия правила сезона v${res.version}`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка расчёта правила');
    }
  };

  const handlePublishSeason = async () => {
    if (!eventDetail) return;
    setError(null);
    try {
      const res = await apiRequest<{ruleVersion: number}>(
        `/events/${eventDetail.id}/standings/publish`,
        {method: 'POST'},
      );
      setFeedback(`Итог сезона опубликован (правило v${res.ruleVersion}). Участники уведомлены.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка публикации сезона');
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventDetail) return;
    setError(null);
    try {
      const res = await apiRequest<{sentCount: number}>(
        `/events/${eventDetail.id}/broadcast`,
        {
          method: 'POST',
          body: JSON.stringify({subject: mailSubject, body: mailBody}),
        },
      );
      setMailSubject('');
      setMailBody('');
      setFeedback(`Рассылка отправлена участникам: ${res.sentCount} писем`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка рассылки');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Кабинет организатора
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Создание мероприятий, конструктор полей заявки, этапы, доступы команды, расчёт и публикация сезона.
          </p>
        </div>

        <Button type="button" onClick={() => setCreatingNew(!creatingNew)}>
          <Plus className="h-4 w-4" />
          {creatingNew ? 'К моим мероприятиям' : 'Новое мероприятие'}
        </Button>
      </div>

      {feedback && (
        <Alert variant="success">
          <AlertDescription>{feedback}</AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {creatingNew ? (
        <Card className="p-6">
          <form onSubmit={handleCreateEvent} className="space-y-5">
            <h2 className="text-lg font-bold text-foreground">Новое мероприятие</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className={labelCls}>Название мероприятия *</label>
                <Input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Например: Кубок Урала по автозвуку"
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelCls}>Описание</label>
                <Textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Формат</label>
                <Select
                  value={newFormat}
                  onChange={(e) => setNewFormat(e.target.value)}
                >
                  {Object.entries(FORMAT_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className={labelCls}>Лимит человек в команде</label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={newTeamLimit}
                  onChange={(e) => setNewTeamLimit(Number(e.target.value))}
                  className="font-mono"
                />
              </div>
              <div>
                <label className={labelCls}>Страна</label>
                <Select
                  value={newCountryId}
                  onChange={(e) => {
                    const cid = Number(e.target.value);
                    setNewCountryId(cid);
                    const firstCity = cities.find((c) => c.country_id === cid);
                    if (firstCity) setNewCityId(firstCity.id);
                  }}
                >
                  {countries.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_ru}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className={labelCls}>Город</label>
                <Select
                  value={newCityId}
                  onChange={(e) => setNewCityId(Number(e.target.value))}
                >
                  {cities
                    .filter((c) => c.country_id === newCountryId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_ru}
                      </option>
                    ))}
                </Select>
              </div>
              <div>
                <label className={labelCls}>Дата начала</label>
                <Input
                  type="date"
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div>
                <label className={labelCls}>Дата окончания</label>
                <Input
                  type="date"
                  value={newEnd}
                  onChange={(e) => setNewEnd(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div>
                <label className={labelCls}>Дедлайн приёма заявок</label>
                <Input
                  type="date"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 text-xs font-medium text-foreground/85">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAutoAccept}
                  onChange={(e) => setNewAutoAccept(e.target.checked)}
                  className="accent-primary"
                />
                Автопринятие заявок
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAllowStaff}
                  onChange={(e) => setNewAllowStaff(e.target.checked)}
                  className="accent-primary"
                />
                Разрешить участие персонала (allow_staff_participation)
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newInviteOnly}
                  onChange={(e) => setNewInviteOnly(e.target.checked)}
                  className="accent-primary"
                />
                Только по приглашениям (invite-only)
              </label>
            </div>

            <Button type="submit" size="lg">
              Создать и опубликовать в каталоге
            </Button>
          </form>
        </Card>
      ) : events.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-base font-semibold text-foreground">
            У вас пока нет мероприятий в управлении
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Создайте первое мероприятие или попросите организатора выдать вам доступ администратора.
          </p>
          <Button type="button" className="mt-4" onClick={() => setCreatingNew(true)}>
            Создать мероприятие
          </Button>
        </Card>
      ) : (
        <>
          <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4">
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Управляемое мероприятие
              </label>
              <Select
                value={selectedEventId || ''}
                onChange={(e) => setSelectedEventId(Number(e.target.value))}
                className="font-semibold"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.city_name})
                  </option>
                ))}
              </Select>
            </div>
            {eventDetail && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenJudging(eventDetail.id)}
                >
                  Внесение результатов
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenStandings(eventDetail.id)}
                >
                  Публичные таблицы
                </Button>
              </div>
            )}
          </Card>

          <TabsList className="w-full justify-start">
            {[
              {id: 'settings', label: 'Параметры'},
              {id: 'fields', label: `Конструктор полей (${fields.length})`},
              {id: 'stages', label: `Этапы (${stages.length})`},
              {id: 'applications', label: `Заявки (${applications.length})`},
              {id: 'staff', label: `Доступы (${staff.length})`},
              {id: 'season', label: 'Итог сезона и правила'},
              {id: 'broadcast', label: 'Рассылка'},
            ].map((t) => (
              <TabsTrigger
                key={t.id}
                active={activeSubTab === t.id}
                onClick={() => setActiveSubTab(t.id as typeof activeSubTab)}
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {eventDetail && activeSubTab === 'settings' && (
            <Card className="p-6">
              <form onSubmit={handleUpdateSettings} className="space-y-4">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-brand" />
                  Настройки мероприятия
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Название</label>
                    <Input
                      type="text"
                      value={eventDetail.title}
                      onChange={(e) =>
                        setEventDetail({...eventDetail, title: e.target.value})
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Лимит команды (чел.)</label>
                    <Input
                      type="number"
                      min={1}
                      value={eventDetail.team_limit}
                      onChange={(e) =>
                        setEventDetail({...eventDetail, team_limit: Number(e.target.value)})
                      }
                      className="font-mono"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Срок приёма заявок</label>
                    <Input
                      type="date"
                      value={eventDetail.application_deadline}
                      onChange={(e) =>
                        setEventDetail({
                          ...eventDetail,
                          application_deadline: e.target.value,
                        })
                      }
                      className="font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 pt-2 text-xs font-medium text-foreground/85">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(eventDetail.auto_accept)}
                      onChange={(e) =>
                        setEventDetail({
                          ...eventDetail,
                          auto_accept: e.target.checked ? 1 : 0,
                        })
                      }
                      className="accent-primary"
                    />
                    Автопринятие заявок
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(eventDetail.allow_staff_participation)}
                      onChange={(e) =>
                        setEventDetail({
                          ...eventDetail,
                          allow_staff_participation: e.target.checked ? 1 : 0,
                        })
                      }
                      className="accent-primary"
                    />
                    Разрешить участие персонала (`allow_staff_participation`)
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(eventDetail.invite_only)}
                      onChange={(e) =>
                        setEventDetail({
                          ...eventDetail,
                          invite_only: e.target.checked ? 1 : 0,
                        })
                      }
                      className="accent-primary"
                    />
                    Только по приглашениям
                  </label>
                </div>

                <Button type="submit">Сохранить параметры</Button>
              </form>
            </Card>
          )}

          {eventDetail && activeSubTab === 'fields' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-7 p-6">
                <h2 className="text-base font-bold text-foreground">
                  Текущие поля формы заявки
                </h2>
                <div className="mt-4 divide-y divide-border">
                  {fields.map((f) => (
                    <div
                      key={f.id}
                      className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0 flex-1 break-words">
                        <div className="font-semibold text-foreground">
                          {f.label}{' '}
                          {f.required ? <span className="text-brand">*</span> : null}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {FIELD_TYPE_LABELS[f.type] || f.type} · ключ:{' '}
                          <span className="font-mono">{f.field_key}</span>
                          {f.depends_on_key
                            ? ` · условие: ${f.depends_on_key}=${f.depends_on_value}`
                            : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteField(f.id)}
                        className="shrink-0 text-xs text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Удалить
                      </button>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="lg:col-span-5 p-6">
                <form onSubmit={handleAddField} className="space-y-3.5">
                  <h3 className="text-sm font-bold text-foreground">
                    Добавить поле в заявку
                  </h3>
                  <div>
                    <label className={labelCls}>Название поля *</label>
                    <Input
                      type="text"
                      required
                      value={fLabel}
                      onChange={(e) => setFLabel(e.target.value)}
                      placeholder="Например: Мощность двигателя (л.с.)"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Тип поля</label>
                    <Select value={fType} onChange={(e) => setFType(e.target.value)}>
                      {Object.entries(FIELD_TYPE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </Select>
                  </div>
                  {(fType === 'select' || fType === 'multiselect' || fType === 'radio') && (
                    <div>
                      <label className={labelCls}>Варианты (через запятую)</label>
                      <Input
                        type="text"
                        value={fOptions}
                        onChange={(e) => setFOptions(e.target.value)}
                        placeholder="Сток, Стрит, Профи"
                      />
                    </div>
                  )}
                  {fType === 'number' && (
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="number"
                        value={fMin}
                        onChange={(e) => setFMin(e.target.value)}
                        placeholder="Мин"
                      />
                      <Input
                        type="number"
                        value={fMax}
                        onChange={(e) => setFMax(e.target.value)}
                        placeholder="Макс"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="text"
                      value={fDependsKey}
                      onChange={(e) => setFDependsKey(e.target.value)}
                      placeholder="Зависит от ключа"
                      className="text-xs"
                    />
                    <Input
                      type="text"
                      value={fDependsVal}
                      onChange={(e) => setFDependsVal(e.target.value)}
                      placeholder="Если равно"
                      className="text-xs"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground/85 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fRequired}
                      onChange={(e) => setFRequired(e.target.checked)}
                      className="accent-primary"
                    />
                    Обязательное поле
                  </label>
                  <Button type="submit" className="w-full">
                    Добавить поле
                  </Button>
                </form>
              </Card>
            </div>
          )}

          {eventDetail && activeSubTab === 'stages' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-7 p-6">
                <h2 className="text-base font-bold text-foreground">
                  Последовательность этапов
                </h2>
                <div className="mt-4 divide-y divide-border">
                  {stages.map((st) => (
                    <div key={st.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <div className="min-w-0 flex-1 break-words">
                        <span className="font-mono text-xs text-muted-foreground mr-2">
                          0{st.stage_order}.
                        </span>
                        <span className="font-semibold text-foreground">{st.title}</span>
                        <div className="text-xs text-muted-foreground">
                          {METRIC_LABELS[st.metric_type]} · Судей: {st.judges_count}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                        {st.status === 'published' ? 'Опубликован' : 'Активен'}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="lg:col-span-5 p-6">
                <form onSubmit={handleAddStage} className="space-y-3.5">
                  <h3 className="text-sm font-bold text-foreground">Добавить этап</h3>
                  <div>
                    <label className={labelCls}>Название этапа *</label>
                    <Input
                      type="text"
                      required
                      value={stTitle}
                      onChange={(e) => setStTitle(e.target.value)}
                      placeholder="Например: Финальный заезд"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Тип метрики</label>
                    <Select
                      value={stMetric}
                      onChange={(e) => setStMetric(e.target.value)}
                    >
                      {Object.entries(METRIC_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className={labelCls}>Количество судей</label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={stJudges}
                      onChange={(e) => setStJudges(Number(e.target.value))}
                      className="font-mono"
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    Добавить этап
                  </Button>
                </form>
              </Card>
            </div>
          )}

          {eventDetail && activeSubTab === 'applications' && (
            <Card className="p-6">
              <h2 className="text-base font-bold text-foreground">
                Поступившие заявки ({applications.length})
              </h2>
              <div className="mt-4 divide-y divide-border">
                {applications.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-foreground">
                        {app.participant_name}{' '}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({app.participant_email})
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        Статус:{' '}
                        <strong className="text-foreground">
                          {APP_STATUS_LABELS[app.status]}
                        </strong>
                        {app.team_name ? ` · Команда «${app.team_name}»` : ''}
                        {app.is_captain ? ' (Капитан)' : ''}
                      </div>
                      {app.values && app.values.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          {app.values.map((v) => (
                            <span key={v.fieldId}>
                              {v.label}: <strong className="text-foreground">{v.value}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {app.status !== 'accepted' && (
                        <Button
                          type="button"
                          variant="success"
                          size="sm"
                          onClick={() => handleReviewApp(app.id, 'accepted')}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Принять
                        </Button>
                      )}
                      {app.status !== 'rejected' && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleReviewApp(app.id, 'rejected')}
                        >
                          <X className="h-3.5 w-3.5" />
                          Отклонить
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {eventDetail && activeSubTab === 'staff' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-7 p-6">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Shield className="h-4 w-4 text-brand" />
                  Роли в рамках мероприятия
                </h2>
                <div className="mt-4 divide-y divide-border">
                  {staff.map((st) => (
                    <div
                      key={st.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <div className="min-w-0 flex-1 break-words">
                        <div className="font-semibold text-foreground">
                          {st.full_name} ({st.email})
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {ROLE_LABELS[st.role_code] || st.name_ru}
                        </div>
                      </div>
                      {st.user_id !== user.id && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStaff(st.id)}
                          className="shrink-0 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          Отозвать
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="lg:col-span-5 p-6">
                <form onSubmit={handleAddStaff} className="space-y-3.5">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-brand" />
                    Выдать доступ по email
                  </h3>
                  <div>
                    <label className={labelCls}>Email пользователя</label>
                    <Input
                      type="email"
                      required
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="judge@example.ru"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Роль на мероприятие</label>
                    <Select
                      value={staffRole}
                      onChange={(e) => setStaffRole(e.target.value as typeof staffRole)}
                    >
                      <option value="judge">Судья / секретарь</option>
                      <option value="event_admin">Администратор мероприятия</option>
                      <option value="observer">Наблюдатель (только просмотр)</option>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full">
                    Выдать доступ
                  </Button>
                </form>
              </Card>
            </div>
          )}

          {eventDetail && activeSubTab === 'season' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-6 p-6 space-y-4">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-brand" />
                  Настраиваемые правила подсчёта сезона
                </h2>
                <div>
                  <label className={labelCls}>Название версии правила</label>
                  <Input
                    type="text"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Режим подсчёта</label>
                  <Select
                    value={ruleMode}
                    onChange={(e) => setRuleMode(e.target.value as typeof ruleMode)}
                  >
                    <option value="sum">Сумма всех этапов</option>
                    <option value="average">Средний балл по пройденным этапам</option>
                    <option value="best_n">Лучшие N этапов</option>
                    <option value="drop_worst">Вычет худшего этапа</option>
                    <option value="formula">Пользовательская формула (Sandbox DSL)</option>
                  </Select>
                </div>
                {ruleMode === 'best_n' && (
                  <div>
                    <label className={labelCls}>Количество лучших этапов (N)</label>
                    <Input
                      type="number"
                      min={1}
                      value={ruleBestN}
                      onChange={(e) => setRuleBestN(Number(e.target.value))}
                      className="font-mono"
                    />
                  </div>
                )}
                <div>
                  <label className={labelCls}>Бонус за прохождение всех этапов</label>
                  <Input
                    type="number"
                    value={ruleBonusAll}
                    onChange={(e) => setRuleBonusAll(Number(e.target.value))}
                    className="font-mono"
                  />
                </div>
                {ruleMode === 'formula' && (
                  <div>
                    <label className={labelCls}>
                      Формула (переменные: s1, s2, sum, avg, best_n, drop_worst, count, bonus)
                    </label>
                    <Input
                      type="text"
                      value={ruleFormula}
                      onChange={(e) => setRuleFormula(e.target.value)}
                      className="font-mono"
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleSeasonRule(true)}
                  >
                    Предпросмотр расчёта
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleSeasonRule(false)}
                  >
                    Сохранить версию
                  </Button>
                  <Button
                    type="button"
                    variant="success"
                    onClick={handlePublishSeason}
                  >
                    Опубликовать итог сезона
                  </Button>
                </div>
              </Card>

              <Card className="lg:col-span-6 p-6">
                <h3 className="text-sm font-bold text-foreground">
                  Предпросмотр итоговой таблицы
                </h3>
                {!rulePreview ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Нажмите «Предпросмотр расчёта», чтобы проверить формулу на текущих результатах этапов до публикации.
                  </p>
                ) : (
                  <div className="mt-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="px-0 pr-3">Место</TableHead>
                          <TableHead className="px-0 pr-3">Участник</TableHead>
                          <TableHead className="px-0 text-right">Баллы</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rulePreview.map((r, i) => (
                          <TableRow key={i}>
                            <TableCell className="px-0 py-2.5 pr-3 font-mono font-bold text-foreground tabular-nums">
                              #{r.place}
                            </TableCell>
                            <TableCell className="px-0 py-2.5 pr-3 text-foreground">
                              {r.participant_name}
                              {r.is_tie ? ' (Ничья)' : ''}
                            </TableCell>
                            <TableCell className="px-0 py-2.5 text-right font-mono font-bold text-brand tabular-nums">
                              {r.score}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </Card>
            </div>
          )}

          {eventDetail && activeSubTab === 'broadcast' && (
            <Card className="max-w-xl p-6">
              <form onSubmit={handleBroadcast} className="space-y-4">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Mail className="h-4 w-4 text-brand" />
                  Рассылка участникам мероприятия
                </h2>
                <div>
                  <label className={labelCls}>Тема письма</label>
                  <Input
                    type="text"
                    required
                    value={mailSubject}
                    onChange={(e) => setMailSubject(e.target.value)}
                    placeholder="Изменение расписания заездов"
                  />
                </div>
                <div>
                  <label className={labelCls}>Текст сообщения</label>
                  <Textarea
                    rows={4}
                    required
                    value={mailBody}
                    onChange={(e) => setMailBody(e.target.value)}
                  />
                </div>
                <Button type="submit">
                  <Send className="h-3.5 w-3.5" />
                  Отправить участникам
                </Button>
              </form>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
