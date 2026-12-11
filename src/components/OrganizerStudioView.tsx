import {
  Check,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Mail,
  Plus,
  Search,
  Send,
  Shield,
  Sliders,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest, createIdempotencyKey} from '../lib/api';
import {exportToCsv, exportToExcel, exportToPdf} from '../lib/exportUtils';
import type {
  ApplicationRow,
  AuthUser,
  DictionaryCity,
  DictionaryCountry,
  EventItem,
  FormFieldItem,
  StageItem,
} from '../types';
import {CityAutocomplete} from './CityAutocomplete';
import {EventCoverPicker} from './EventCoverPicker';
import {FormBuilderWorkspace} from './FormBuilderWorkspace';
import {VenuePicker} from './VenuePicker';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Card} from './ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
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
  initialCreateMode?: boolean;
  onConsumeCreateMode?: () => void;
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

const EVENT_FORMATS = ['car_audio', 'tuning_expo', 'city_quest', 'quiz', 'sport'];
const METRIC_TYPES = ['db', 'points', 'time', 'vote'];

const labelCls = 'block text-xs font-semibold text-foreground/85 mb-1';

export const OrganizerStudioView: React.FC<OrganizerStudioViewProps> = ({
  user,
  initialEventId,
  initialCreateMode,
  onConsumeCreateMode,
  onOpenAuth,
  onOpenJudging,
  onOpenStandings,
}) => {
  const {
    lang,
    t,
    getFormatLabel,
    getMetricLabel,
    getAppStatusLabel,
    getRoleLabel,
    getCountryName,
    getCityName,
  } = useLanguage();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(
    initialEventId || null,
  );
  const [activeSubTab, setActiveSubTab] = useState<
    'settings' | 'fields' | 'stages' | 'applications' | 'staff' | 'season' | 'broadcast'
  >('settings');
  const [creatingNew, setCreatingNew] = useState(Boolean(initialCreateMode));

  useEffect(() => {
    if (initialCreateMode) {
      setCreatingNew(true);
      onConsumeCreateMode?.();
    }
  }, [initialCreateMode, onConsumeCreateMode]);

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
  const [newVenueAddress, setNewVenueAddress] = useState('');
  const [newVenueLat, setNewVenueLat] = useState<number | null>(null);
  const [newVenueLng, setNewVenueLng] = useState<number | null>(null);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newMobileImageUrl, setNewMobileImageUrl] = useState('');

  const [stTitle, setStTitle] = useState('');
  const [stMetric, setStMetric] = useState('points');
  const [stJudges, setStJudges] = useState(1);

  const [appSearch, setAppSearch] = useState('');
  const [editingApp, setEditingApp] = useState<ApplicationRow | null>(null);
  const [editAppStatus, setEditAppStatus] = useState<ApplicationRow['status']>('submitted');
  const [editAppRejection, setEditAppRejection] = useState('');
  const [editAppTeamName, setEditAppTeamName] = useState('');
  const [editAppIsCaptain, setEditAppIsCaptain] = useState(false);
  const [editAppValues, setEditAppValues] = useState<Record<string, string>>({});
  const [savingAppEdit, setSavingAppEdit] = useState(false);

  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<'event_admin' | 'organizer' | 'judge' | 'observer'>('judge');

  const [ruleName, setRuleName] = useState('Season rule v2');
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
        if (co.items.length > 0 && !co.items.some((c) => c.id === newCountryId)) {
          setNewCountryId(co.items[0].id);
        }
        if (ci.items.length > 0 && !ci.items.some((c) => c.id === newCityId)) {
          setNewCityId(ci.items[0].id);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mergeCityIntoState = (city: DictionaryCity) => {
    setCities((prev) => (prev.some((c) => c.id === city.id) ? prev : [...prev, city]));
  };

  const loadManagedEvents = () => {
    if (!user) return;
    apiRequest<{items: EventItem[]}>('/events?mine=1&manage=1')
      .then((res) => {
        setEvents(res.items);
        if (initialEventId && res.items.some((e) => e.id === initialEventId)) {
          setSelectedEventId(initialEventId);
        } else if (res.items.length > 0 && (!selectedEventId || !res.items.some((e) => e.id === selectedEventId))) {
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
        <h1 className="text-xl font-bold text-foreground">{t.organizer.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.organizer.guestDesc}</p>
        <Button type="button" size="lg" onClick={onOpenAuth} className="mt-5">
          {t.organizer.loginBtn}
        </Button>
      </Card>
    );
  }

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!newCityId) {
      setError(t.organizer.errSelectCity);
      return;
    }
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
          venueAddress: newVenueAddress || null,
          venueLat: newVenueLat,
          venueLng: newVenueLng,
          imageUrl: newImageUrl.trim() || null,
          imageMobileUrl: newMobileImageUrl.trim() || null,
        }),
      });
      setCreatingNew(false);
      setNewTitle('');
      setNewDesc('');
      setNewVenueAddress('');
      setNewVenueLat(null);
      setNewVenueLng(null);
      setNewImageUrl('');
      setNewMobileImageUrl('');
      setFeedback(t.organizer.msgCreated);
      loadManagedEvents();
      setSelectedEventId(res.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errCreate);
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
          countryId: eventDetail.country_id,
          cityId: eventDetail.city_id,
          teamLimit: eventDetail.team_limit,
          autoAccept: Boolean(eventDetail.auto_accept),
          allowStaffParticipation: Boolean(eventDetail.allow_staff_participation),
          inviteOnly: Boolean(eventDetail.invite_only),
          applicationDeadline: eventDetail.application_deadline,
          venueAddress: eventDetail.venue_address ?? null,
          venueLat: eventDetail.venue_lat ?? null,
          venueLng: eventDetail.venue_lng ?? null,
          imageUrl: eventDetail.image_url?.trim() || null,
          imageMobileUrl: eventDetail.image_mobile_url?.trim() || null,
        }),
      });
      setFeedback(t.organizer.msgSettingsSaved);
      loadManagedEvents();
      loadSelectedEvent(eventDetail.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errSave);
    }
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
      setFeedback(t.organizer.msgStageAdded);
      loadSelectedEvent(eventDetail.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errStage);
    }
  };

  const filteredApplications = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter((a) => {
      const hay = [
        String(a.id),
        a.participant_name || '',
        a.participant_email || '',
        a.team_name || '',
        getAppStatusLabel(a.status),
        ...(a.values || []).map((v) => `${v.label} ${v.value}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [applications, appSearch, getAppStatusLabel]);

  const openEditApplication = (app: ApplicationRow) => {
    const initVals: Record<string, string> = {};
    for (const f of fields) {
      initVals[String(f.id)] = '';
    }
    for (const v of app.values || []) {
      initVals[String(v.fieldId)] = v.value ?? '';
    }
    setEditingApp(app);
    setEditAppStatus(app.status);
    setEditAppRejection(app.rejection_reason || '');
    setEditAppTeamName(app.team_name || '');
    setEditAppIsCaptain(Boolean(app.is_captain));
    setEditAppValues(initVals);
    setError(null);
  };

  const handleSaveApplicationEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventDetail || !editingApp) return;
    setSavingAppEdit(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/applications/${editingApp.id}`, {
        method: 'PATCH',
        idempotencyKey: createIdempotencyKey('app-edit'),
        body: JSON.stringify({
          status: editAppStatus,
          rejectionReason: editAppStatus === 'rejected' ? editAppRejection : null,
          teamName: editAppTeamName.trim() || null,
          isCaptain: editAppIsCaptain,
          values: editAppValues,
        }),
      });
      setEditingApp(null);
      setFeedback(t.organizer.msgAppSaved);
      loadSelectedEvent(eventDetail.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errAppSave);
    } finally {
      setSavingAppEdit(false);
    }
  };

  const buildApplicationsExport = () => {
    const yesWord = lang === 'en' ? 'Yes' : 'Да';
    const noWord = lang === 'en' ? 'No' : 'Нет';
    const headers = [
      'ID',
      t.standings.colParticipant,
      'Email',
      t.organizer.editAppStatusLabel,
      t.organizer.teamPrefix,
      t.detail.captainLabel,
      lang === 'en' ? 'Submitted At' : 'Дата подачи',
      t.organizer.editAppRejectionLabel,
      ...fields.map((f) => f.label),
    ];
    const rows = filteredApplications.map((app) => {
      const valueByFieldId = new Map<number, string>();
      for (const v of app.values || []) {
        valueByFieldId.set(v.fieldId, v.value);
      }
      return [
        app.id,
        app.participant_name || '',
        app.participant_email || '',
        getAppStatusLabel(app.status),
        app.team_name || '',
        app.is_captain ? yesWord : noWord,
        app.submitted_at || app.created_at || '',
        app.rejection_reason || '',
        ...fields.map((f) => valueByFieldId.get(f.id) ?? ''),
      ];
    });
    return {headers, rows};
  };

  const handleExportApplications = async (kind: 'xlsx' | 'csv' | 'pdf') => {
    if (!eventDetail) return;
    const {headers, rows} = buildApplicationsExport();
    const baseName = `applications_${eventDetail.title || `event_${eventDetail.id}`}`;
    if (kind === 'xlsx') {
      exportToExcel(baseName, t.organizer.tabApps, headers, rows);
    } else if (kind === 'csv') {
      exportToCsv(baseName, headers, rows);
    } else {
      await exportToPdf(
        baseName,
        `${eventDetail.title} — ${t.organizer.appsTitle}`,
        `${getCityName(eventDetail)} · ${applications.length}`,
        headers,
        rows,
      );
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
          rejectionReason:
            status === 'rejected'
              ? lang === 'en'
                ? 'Rejected by organizer'
                : 'Отклонено организатором'
              : undefined,
        }),
      });
      setFeedback(status === 'accepted' ? t.organizer.msgAppAccepted : t.organizer.msgAppRejected);
      loadSelectedEvent(eventDetail.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errReview);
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
      setFeedback(t.organizer.msgStaffGranted);
      loadSelectedEvent(eventDetail.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errStaff);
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
        idempotencyKey: previewOnly ? undefined : createIdempotencyKey('rule'),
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
        setFeedback(`${t.organizer.msgSeasonSaved}${res.version}`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errRule);
    }
  };

  const handlePublishSeason = async () => {
    if (!eventDetail) return;
    setError(null);
    try {
      const res = await apiRequest<{ruleVersion: number}>(
        `/events/${eventDetail.id}/standings/publish`,
        {method: 'POST', idempotencyKey: createIdempotencyKey('pub-season')},
      );
      setFeedback(
        t.organizer.msgSeasonPublished.replace('{v}', String(res.ruleVersion)),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errPublish);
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
      setFeedback(t.organizer.msgBroadcastSent.replace('{n}', String(res.sentCount)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errBroadcast);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {t.organizer.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.organizer.subtitle}</p>
        </div>

        <Button type="button" onClick={() => setCreatingNew(!creatingNew)}>
          <Plus className="h-4 w-4" />
          {creatingNew ? t.organizer.backToEvents : t.organizer.newEventBtn}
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
        <Card key="create-new-event" className="p-4 sm:p-6 overflow-hidden animate-ios-tab">
          <form onSubmit={handleCreateEvent} className="space-y-5 min-w-0">
            <h2 className="text-lg font-bold text-foreground">{t.organizer.newEventTitle}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
              <div className="md:col-span-2 min-w-0">
                <label className={labelCls}>{t.organizer.eventTitleLabel}</label>
                <Input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={t.organizer.eventTitlePlaceholder}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelCls}>{t.organizer.descLabel}</label>
                <Textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>{t.organizer.formatLabel}</label>
                <Select
                  value={newFormat}
                  onChange={(e) => setNewFormat(e.target.value)}
                >
                  {EVENT_FORMATS.map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {getFormatLabel(fmt)}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className={labelCls}>
                  {t.organizer.teamLimitLabel}{' '}
                  <span className="font-normal text-muted-foreground">
                    ({t.organizer.teamLimitHint})
                  </span>
                </label>
                <Input
                  type="number"
                  min={0}
                  value={newTeamLimit}
                  onChange={(e) =>
                    setNewTeamLimit(
                      e.target.value === ''
                        ? 0
                        : Math.max(0, Math.floor(Number(e.target.value))),
                    )
                  }
                  className="font-mono"
                />
              </div>
              <div>
                <label className={labelCls}>{t.organizer.countryLabel}</label>
                <Select
                  value={newCountryId}
                  onChange={(e) => {
                    const cid = Number(e.target.value);
                    setNewCountryId(cid);
                    const firstCity = cities.find((c) => c.country_id === cid);
                    setNewCityId(firstCity ? firstCity.id : 0);
                  }}
                >
                  {countries.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCountryName(c)} ({c.iso})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className={labelCls}>{t.organizer.cityLabel}</label>
                <CityAutocomplete
                  mode="picker"
                  countryId={newCountryId}
                  selectedCityId={newCityId}
                  cities={cities}
                  onSelectCity={(city) => {
                    mergeCityIntoState(city);
                    setNewCountryId(city.country_id);
                    setNewCityId(city.id);
                  }}
                />
              </div>
              <div className="min-w-0">
                <label className={labelCls}>{t.organizer.startDateLabel}</label>
                <Input
                  type="date"
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="min-w-0">
                <label className={labelCls}>{t.organizer.endDateLabel}</label>
                <Input
                  type="date"
                  value={newEnd}
                  onChange={(e) => setNewEnd(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="min-w-0">
                <label className={labelCls}>{t.organizer.deadlineLabel}</label>
                <Input
                  type="date"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>

            <EventCoverPicker
              format={newFormat}
              imageUrl={newImageUrl}
              mobileImageUrl={newMobileImageUrl}
              onChangeDesktop={setNewImageUrl}
              onChangeMobile={setNewMobileImageUrl}
            />

            {(() => {
              const selectedNewCity = cities.find((c) => c.id === newCityId);
              return (
                <VenuePicker
                  address={newVenueAddress}
                  lat={newVenueLat}
                  lng={newVenueLng}
                  fallbackLat={selectedNewCity?.lat ?? 55.7558}
                  fallbackLng={selectedNewCity?.lng ?? 37.6173}
                  cityName={
                    selectedNewCity
                      ? lang === 'en' && selectedNewCity.name_en
                        ? selectedNewCity.name_en
                        : selectedNewCity.name_ru
                      : undefined
                  }
                  onChange={(next) => {
                    setNewVenueAddress(next.address);
                    setNewVenueLat(next.lat);
                    setNewVenueLng(next.lng);
                  }}
                />
              );
            })()}

            <div className="flex flex-wrap gap-6 pt-2 text-xs font-medium text-foreground/85">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAutoAccept}
                  onChange={(e) => setNewAutoAccept(e.target.checked)}
                  className="accent-primary"
                />
                {t.organizer.autoAcceptCheck}
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAllowStaff}
                  onChange={(e) => setNewAllowStaff(e.target.checked)}
                  className="accent-primary"
                />
                {t.organizer.allowStaffCheck}
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newInviteOnly}
                  onChange={(e) => setNewInviteOnly(e.target.checked)}
                  className="accent-primary"
                />
                {t.organizer.inviteOnlyCheck}
              </label>
            </div>

            <Button type="submit" size="lg">
              {t.organizer.createAndPublishBtn}
            </Button>
          </form>
        </Card>
      ) : events.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-base font-semibold text-foreground">
            {t.organizer.noEventsTitle}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{t.organizer.noEventsDesc}</p>
          <Button type="button" className="mt-4" onClick={() => setCreatingNew(true)}>
            {t.organizer.createFirstBtn}
          </Button>
        </Card>
      ) : (
        <>
          <Card className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 p-4">
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                {t.organizer.managedEventLabel}
              </label>
              <Select
                value={selectedEventId || ''}
                onChange={(e) => setSelectedEventId(Number(e.target.value))}
                className="h-[42px] font-semibold"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({getCityName(ev)})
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
                  className="h-[42px]"
                >
                  {t.organizer.judgingBtn}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenStandings(eventDetail.id)}
                  className="h-[42px]"
                >
                  {t.organizer.standingsBtn}
                </Button>
              </div>
            )}
          </Card>

          <TabsList className="w-full justify-start">
            {[
              {id: 'settings', label: t.organizer.tabSettings},
              {id: 'fields', label: `${t.organizer.tabFields} (${fields.length})`},
              {id: 'stages', label: `${t.organizer.tabStages} (${stages.length})`},
              {id: 'applications', label: `${t.organizer.tabApps} (${applications.length})`},
              {id: 'staff', label: `${t.organizer.tabStaff} (${staff.length})`},
              {id: 'season', label: t.organizer.tabSeason},
              {id: 'broadcast', label: t.organizer.tabBroadcast},
            ].map((tab) => (
              <TabsTrigger
                key={tab.id}
                active={activeSubTab === tab.id}
                onClick={() => setActiveSubTab(tab.id as typeof activeSubTab)}
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <div key={activeSubTab} className="animate-ios-tab">
          {eventDetail && activeSubTab === 'settings' && (
            <Card className="p-4 sm:p-6 overflow-hidden">
              <form onSubmit={handleUpdateSettings} className="space-y-4 min-w-0">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-brand" />
                  {t.organizer.settingsTitle}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
                  <div className="min-w-0">
                    <label className={labelCls}>{t.organizer.nameLabel}</label>
                    <Input
                      type="text"
                      value={eventDetail.title}
                      onChange={(e) =>
                        setEventDetail({...eventDetail, title: e.target.value})
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>
                      {t.organizer.teamLimitShort}{' '}
                      <span className="font-normal text-muted-foreground">
                        ({t.organizer.teamLimitHint})
                      </span>
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={eventDetail.team_limit}
                      onChange={(e) =>
                        setEventDetail({
                          ...eventDetail,
                          team_limit:
                            e.target.value === ''
                              ? 0
                              : Math.max(0, Math.floor(Number(e.target.value))),
                        })
                      }
                      className="font-mono"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t.organizer.countryLabel}</label>
                    <Select
                      value={eventDetail.country_id}
                      onChange={(e) => {
                        const cid = Number(e.target.value);
                        const firstCity = cities.find((c) => c.country_id === cid);
                        setEventDetail({
                          ...eventDetail,
                          country_id: cid,
                          city_id: firstCity ? firstCity.id : 0,
                        });
                      }}
                    >
                      {countries.map((c) => (
                        <option key={c.id} value={c.id}>
                          {getCountryName(c)} ({c.iso})
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className={labelCls}>{t.organizer.cityLabel}</label>
                    <CityAutocomplete
                      mode="picker"
                      countryId={eventDetail.country_id}
                      selectedCityId={eventDetail.city_id}
                      cities={cities}
                      onSelectCity={(city) => {
                        mergeCityIntoState(city);
                        setEventDetail({
                          ...eventDetail,
                          country_id: city.country_id,
                          city_id: city.id,
                          city_name: city.name_ru,
                          city_name_en: city.name_en,
                        });
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <label className={labelCls}>{t.organizer.appDeadlineShort}</label>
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

                <EventCoverPicker
                  format={eventDetail.format}
                  imageUrl={eventDetail.image_url || ''}
                  mobileImageUrl={eventDetail.image_mobile_url || ''}
                  onChangeDesktop={(nextUrl) =>
                    setEventDetail({
                      ...eventDetail,
                      image_url: nextUrl,
                    })
                  }
                  onChangeMobile={(nextUrl) =>
                    setEventDetail({
                      ...eventDetail,
                      image_mobile_url: nextUrl,
                    })
                  }
                />

                {(() => {
                  const selectedCity = cities.find((c) => c.id === eventDetail.city_id);
                  return (
                    <VenuePicker
                      address={eventDetail.venue_address || ''}
                      lat={
                        eventDetail.venue_lat !== undefined && eventDetail.venue_lat !== null
                          ? Number(eventDetail.venue_lat)
                          : null
                      }
                      lng={
                        eventDetail.venue_lng !== undefined && eventDetail.venue_lng !== null
                          ? Number(eventDetail.venue_lng)
                          : null
                      }
                      fallbackLat={selectedCity?.lat ?? eventDetail.lat ?? 55.7558}
                      fallbackLng={selectedCity?.lng ?? eventDetail.lng ?? 37.6173}
                      cityName={getCityName(eventDetail)}
                      onChange={(next) =>
                        setEventDetail({
                          ...eventDetail,
                          venue_address: next.address,
                          venue_lat: next.lat,
                          venue_lng: next.lng,
                        })
                      }
                    />
                  );
                })()}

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
                    {t.organizer.autoAcceptCheck}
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
                    {t.organizer.allowStaffCheck}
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
                    {t.organizer.inviteOnlyCheck}
                  </label>
                </div>

                <Button type="submit">{t.organizer.saveSettingsBtn}</Button>
              </form>
            </Card>
          )}

          {eventDetail && activeSubTab === 'fields' && (
            <FormBuilderWorkspace
              eventDetail={eventDetail}
              fields={fields}
              onReloadEvent={() => loadSelectedEvent(eventDetail.id)}
              onFieldsLocalUpdate={setFields}
              onFeedback={(msg) => setFeedback(msg || null)}
              onError={(msg) => setError(msg || null)}
            />
          )}

          {eventDetail && activeSubTab === 'stages' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-7 p-6">
                <h2 className="text-base font-bold text-foreground">
                  {t.organizer.stagesTitle}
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
                          {getMetricLabel(st.metric_type)} · {t.organizer.judgesCount}{' '}
                          {st.judges_count}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                        {st.status === 'published'
                          ? t.organizer.statusPublished
                          : t.organizer.statusActive}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="lg:col-span-5 p-6">
                <form onSubmit={handleAddStage} className="space-y-3.5">
                  <h3 className="text-sm font-bold text-foreground">
                    {t.organizer.addStageTitle}
                  </h3>
                  <div>
                    <label className={labelCls}>{t.organizer.stageTitleLabel}</label>
                    <Input
                      type="text"
                      required
                      value={stTitle}
                      onChange={(e) => setStTitle(e.target.value)}
                      placeholder={t.organizer.stageTitlePlaceholder}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t.organizer.metricTypeLabel}</label>
                    <Select
                      value={stMetric}
                      onChange={(e) => setStMetric(e.target.value)}
                    >
                      {METRIC_TYPES.map((k) => (
                        <option key={k} value={k}>
                          {getMetricLabel(k)}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className={labelCls}>{t.organizer.judgesCountLabel}</label>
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
                    {t.organizer.addStageBtn}
                  </Button>
                </form>
              </Card>
            </div>
          )}

          {eventDetail && activeSubTab === 'applications' && (
            <Card className="p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <h2 className="text-base font-bold text-foreground">
                  {t.organizer.appsTitle} ({filteredApplications.length}
                  {appSearch.trim() ? ` / ${applications.length}` : ''})
                </h2>

                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="search"
                      value={appSearch}
                      onChange={(e) => setAppSearch(e.target.value)}
                      placeholder={t.organizer.appsSearchPlaceholder}
                      className="h-9 pl-8 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={filteredApplications.length === 0}
                    onClick={() => void handleExportApplications('xlsx')}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    {t.organizer.exportXlsx}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={filteredApplications.length === 0}
                    onClick={() => void handleExportApplications('csv')}
                  >
                    <Download className="h-3.5 w-3.5 text-brand" />
                    {t.organizer.exportCsv}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={filteredApplications.length === 0}
                    onClick={() => void handleExportApplications('pdf')}
                  >
                    <FileText className="h-3.5 w-3.5 text-brand" />
                    {t.organizer.exportPdf}
                  </Button>
                </div>
              </div>

              <div className="divide-y divide-border">
                {filteredApplications.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0 flex-1 break-words">
                      <div className="text-sm font-bold text-foreground">
                        <span className="font-mono text-xs text-muted-foreground mr-1.5">
                          #{app.id}
                        </span>
                        {app.participant_name}{' '}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({app.participant_email})
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {t.organizer.statusPrefix}{' '}
                        <strong className="text-foreground">
                          {getAppStatusLabel(app.status)}
                        </strong>
                        {app.team_name ? ` · ${t.organizer.teamPrefix} «${app.team_name}»` : ''}
                        {app.is_captain ? ` ${t.organizer.captainTag}` : ''}
                      </div>
                      {app.rejection_reason && app.status === 'rejected' && (
                        <div className="mt-0.5 text-xs text-red-600 dark:text-red-400">
                          {app.rejection_reason}
                        </div>
                      )}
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
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditApplication(app)}
                      >
                        <Edit3 className="h-3.5 w-3.5 text-brand" />
                        {t.organizer.editAppBtn}
                      </Button>
                      {app.status !== 'accepted' && (
                        <Button
                          type="button"
                          variant="success"
                          size="sm"
                          onClick={() => handleReviewApp(app.id, 'accepted')}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {t.organizer.acceptBtn}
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
                          {t.organizer.rejectBtn}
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
                  {t.organizer.staffTitle}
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
                          {getRoleLabel(st.role_code, st.name_ru)}
                        </div>
                      </div>
                      {st.user_id !== user.id && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStaff(st.id)}
                          className="shrink-0 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {t.organizer.revokeBtn}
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
                    {t.organizer.grantTitle}
                  </h3>
                  <div>
                    <label className={labelCls}>{t.organizer.userEmailLabel}</label>
                    <Input
                      type="email"
                      required
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="judge@example.ru"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t.organizer.eventRoleLabel}</label>
                    <Select
                      value={staffRole}
                      onChange={(e) => setStaffRole(e.target.value as typeof staffRole)}
                    >
                      <option value="judge">{t.organizer.roleJudgeOpt}</option>
                      <option value="organizer">{t.organizer.roleOrganizerOpt}</option>
                      <option value="event_admin">{t.organizer.roleAdminOpt}</option>
                      <option value="observer">{t.organizer.roleObserverOpt}</option>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full">
                    {t.organizer.grantBtn}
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
                  {t.organizer.seasonTitle}
                </h2>
                <div>
                  <label className={labelCls}>{t.organizer.ruleNameLabel}</label>
                  <Input
                    type="text"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t.organizer.ruleModeLabel}</label>
                  <Select
                    value={ruleMode}
                    onChange={(e) => setRuleMode(e.target.value as typeof ruleMode)}
                  >
                    <option value="sum">{t.organizer.modeSum}</option>
                    <option value="average">{t.organizer.modeAvg}</option>
                    <option value="best_n">{t.organizer.modeBestN}</option>
                    <option value="drop_worst">{t.organizer.modeDropWorst}</option>
                    <option value="formula">{t.organizer.modeFormula}</option>
                  </Select>
                </div>
                {ruleMode === 'best_n' && (
                  <div>
                    <label className={labelCls}>{t.organizer.bestNLabel}</label>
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
                  <label className={labelCls}>{t.organizer.bonusAllLabel}</label>
                  <Input
                    type="number"
                    value={ruleBonusAll}
                    onChange={(e) => setRuleBonusAll(Number(e.target.value))}
                    className="font-mono"
                  />
                </div>
                {ruleMode === 'formula' && (
                  <div>
                    <label className={labelCls}>{t.organizer.formulaLabel}</label>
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
                    {t.organizer.previewCalcBtn}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleSeasonRule(false)}
                  >
                    {t.organizer.saveVersionBtn}
                  </Button>
                  <Button
                    type="button"
                    variant="success"
                    onClick={handlePublishSeason}
                  >
                    {t.organizer.publishSeasonBtn}
                  </Button>
                </div>
              </Card>

              <Card className="lg:col-span-6 p-6">
                <h3 className="text-sm font-bold text-foreground">
                  {t.organizer.previewTitle}
                </h3>
                {!rulePreview ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {t.organizer.previewEmpty}
                  </p>
                ) : (
                  <div className="mt-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="px-0 pr-3">{t.organizer.colPlace}</TableHead>
                          <TableHead className="px-0 pr-3">{t.organizer.colParticipant}</TableHead>
                          <TableHead className="px-0 text-right">{t.organizer.colPoints}</TableHead>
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
                              {r.is_tie ? ` ${t.organizer.tieTag}` : ''}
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
                  {t.organizer.broadcastTitle}
                </h2>
                <div>
                  <label className={labelCls}>{t.organizer.mailSubjectLabel}</label>
                  <Input
                    type="text"
                    required
                    value={mailSubject}
                    onChange={(e) => setMailSubject(e.target.value)}
                    placeholder={t.organizer.mailSubjectPlaceholder}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t.organizer.mailBodyLabel}</label>
                  <Textarea
                    rows={4}
                    required
                    value={mailBody}
                    onChange={(e) => setMailBody(e.target.value)}
                  />
                </div>
                <Button type="submit">
                  <Send className="h-3.5 w-3.5" />
                  {t.organizer.sendBroadcastBtn}
                </Button>
              </form>
            </Card>
          )}
          </div>
        </>
      )}

      <Dialog open={Boolean(editingApp)} onOpenChange={(o) => !o && setEditingApp(null)}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          {editingApp && (
            <form onSubmit={handleSaveApplicationEdit} className="space-y-4">
              <DialogHeader>
                <DialogTitle>
                  {t.organizer.editAppModalTitle}
                  {editingApp.id}
                </DialogTitle>
                <DialogDescription>
                  {editingApp.participant_name} ({editingApp.participant_email})
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0">
                <div className="min-w-0">
                  <label className={labelCls}>{t.organizer.editAppStatusLabel}</label>
                  <Select
                    value={editAppStatus}
                    onChange={(e) =>
                      setEditAppStatus(e.target.value as ApplicationRow['status'])
                    }
                  >
                    {(['draft', 'submitted', 'accepted', 'rejected'] as const).map((st) => (
                      <option key={st} value={st}>
                        {getAppStatusLabel(st)}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className={labelCls}>{t.organizer.editAppTeamLabel}</label>
                  <Input
                    type="text"
                    value={editAppTeamName}
                    onChange={(e) => setEditAppTeamName(e.target.value)}
                    placeholder={t.applicationModal.teamPlaceholder}
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={editAppIsCaptain}
                  onChange={(e) => setEditAppIsCaptain(e.target.checked)}
                  className="accent-primary"
                />
                {t.organizer.editAppCaptainCheck}
              </label>

              {editAppStatus === 'rejected' && (
                <div>
                  <label className={labelCls}>{t.organizer.editAppRejectionLabel}</label>
                  <Input
                    type="text"
                    value={editAppRejection}
                    onChange={(e) => setEditAppRejection(e.target.value)}
                  />
                </div>
              )}

              {fields.length > 0 && (
                <div className="space-y-3 border-t border-border pt-3">
                  {fields.map((field) => {
                    const key = String(field.id);
                    const val = editAppValues[key] ?? '';
                    let opts: string[] = [];
                    if (field.options_json) {
                      try {
                        const parsed = JSON.parse(field.options_json);
                        if (Array.isArray(parsed)) opts = parsed.map(String);
                      } catch {
                        opts = [];
                      }
                    }

                    if (field.type === 'select' || field.type === 'radio') {
                      return (
                        <div key={field.id}>
                          <label className={labelCls}>{field.label}</label>
                          <Select
                            value={val}
                            onChange={(e) =>
                              setEditAppValues((prev) => ({...prev, [key]: e.target.value}))
                            }
                          >
                            <option value="">{t.applicationModal.selectPlaceholder}</option>
                            {opts.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </Select>
                        </div>
                      );
                    }

                    if (field.type === 'multiselect') {
                      const selectedList = val
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      return (
                        <div key={field.id}>
                          <label className={labelCls}>{field.label}</label>
                          <div className="flex flex-wrap gap-2">
                            {opts.map((opt) => {
                              const active = selectedList.includes(opt);
                              return (
                                <label
                                  key={opt}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={active}
                                    onChange={(e) => {
                                      const next = e.target.checked
                                        ? [...selectedList, opt]
                                        : selectedList.filter((item) => item !== opt);
                                      setEditAppValues((prev) => ({
                                        ...prev,
                                        [key]: next.join(', '),
                                      }));
                                    }}
                                    className="accent-primary"
                                  />
                                  <span>{opt}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    if (field.type === 'checkbox') {
                      return (
                        <label
                          key={field.id}
                          className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={val === 'true'}
                            onChange={(e) =>
                              setEditAppValues((prev) => ({
                                ...prev,
                                [key]: e.target.checked ? 'true' : 'false',
                              }))
                            }
                            className="accent-primary"
                          />
                          <span>{field.label}</span>
                        </label>
                      );
                    }

                    return (
                      <div key={field.id} className="min-w-0">
                        <label className={labelCls}>{field.label}</label>
                        <Input
                          type={
                            field.type === 'number'
                              ? 'number'
                              : field.type === 'date'
                                ? 'date'
                                : 'text'
                          }
                          value={val}
                          onChange={(e) =>
                            setEditAppValues((prev) => ({...prev, [key]: e.target.value}))
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingApp(null)}
                >
                  {t.organizer.editAppCancelBtn}
                </Button>
                <Button type="submit" disabled={savingAppEdit}>
                  {t.organizer.editAppSaveBtn}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
