import {Ban, CheckCircle2, Eye, EyeOff, FileClock, ShieldCheck, Trash2, UserPlus} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest} from '../lib/api';
import {getEventLifecycleState, hasEventStarted} from '../lib/stageHelpers';
import type {AuthUser, EventItem, UserRolesPayload} from '../types';
import {LifecycleBadge} from './LifecycleBadge';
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

interface AdminUserRow {
  id: number;
  email: string;
  full_name: string;
  banned: number;
  two_fa_enabled: number;
  created_at: string;
  isOwner: boolean;
  roles: UserRolesPayload;
}

interface AuditLogRow {
  id: number;
  event_id: number;
  event_title: string;
  entity: string;
  entity_id: number;
  actor_name: string;
  actor_email: string;
  action: string;
  old_value: string | null;
  new_value: string | null;
  stage_title?: string | null;
  metric_type?: string | null;
  participant_name?: string | null;
  team_name?: string | null;
  created_at: string;
}

export const OwnerAdminView: React.FC<{
  user: AuthUser | null;
  isOwner: boolean;
  onOpenOwnerClaim: () => void;
}> = ({user, isOwner, onOpenOwnerClaim}) => {
  const {t, lang, getFormatLabel, getCityName} = useLanguage();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [tab, setTab] = useState<'users' | 'catalog' | 'audit'>('users');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create staff account form state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRoleCode, setNewRoleCode] = useState<'event_admin' | 'organizer' | 'judge'>(
    'organizer',
  );
  const [newEventId, setNewEventId] = useState<string>('');
  const [creatingUser, setCreatingUser] = useState(false);
  const [updatingRoleId, setUpdatingRoleId] = useState<number | null>(null);
  const [cancelEventTarget, setCancelEventTarget] = useState<EventItem | null>(null);
  const [cancelEventReason, setCancelEventReason] = useState('');
  const [deleteEventTarget, setDeleteEventTarget] = useState<EventItem | null>(null);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);

  const loadAdmin = () => {
    if (!user || !isOwner) return;
    Promise.all([
      apiRequest<{items: AdminUserRow[]}>('/admin/users'),
      apiRequest<{items: EventItem[]}>('/events?include_all=1'),
      apiRequest<{items: AuditLogRow[]}>('/admin/audit/results'),
    ])
      .then(([u, e, a]) => {
        setUsers(u.items);
        setEvents(e.items);
        setAuditLogs(a.items);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : t.organizer.errSave));
  };

  useEffect(() => {
    loadAdmin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isOwner]);

  if (!user || !isOwner) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <ShieldCheck className="mx-auto h-8 w-8 text-brand" />
        <h1 className="mt-3 text-xl font-bold text-foreground">{t.admin.guestTitle}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.admin.guestDesc}</p>
        <Button type="button" size="lg" onClick={onOpenOwnerClaim} className="mt-5">
          {t.admin.claimBtn}
        </Button>
      </Card>
    );
  }

  const getPrimaryEditableRole = (row: AdminUserRow): string => {
    const elevated = row.roles?.globalRoles?.find(
      (r) => r.role_code !== 'participant' && r.role_code !== 'owner',
    );
    return elevated?.role_code || 'participant';
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest('/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName: newName,
          email: newEmail,
          password: newPassword,
          roleCode: newRoleCode,
          eventId: newEventId ? Number(newEventId) : null,
        }),
      });
      setFeedback(`${t.admin.msgUserCreated} ${newEmail}`);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewEventId('');
      loadAdmin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errSave);
    } finally {
      setCreatingUser(false);
    }
  };

  const handleChangeRole = async (targetUser: AdminUserRow, roleCode: string) => {
    if (targetUser.isOwner) return;
    setUpdatingRoleId(targetUser.id);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/admin/users/${targetUser.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({roleCode}),
      });
      setFeedback(`${targetUser.email} — ${t.admin.msgRoleUpdated}`);
      loadAdmin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errSave);
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleBanToggle = async (targetUser: AdminUserRow) => {
    setError(null);
    try {
      await apiRequest(
        `/admin/users/${targetUser.id}/${targetUser.banned ? 'unban' : 'ban'}`,
        {method: 'POST'},
      );
      setFeedback(
        targetUser.banned
          ? `${targetUser.email} — ${t.admin.active}`
          : `${targetUser.email} — ${t.admin.banned}`,
      );
      loadAdmin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errSave);
    }
  };

  const parseAuditJson = (raw: string | null): Record<string, unknown> | null => {
    if (!raw || !raw.trim()) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object'
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  };

  const getMetricUnitSuffix = (metricType?: string | null): string => {
    if (metricType === 'db') return lang === 'en' ? 'dB' : 'дБ';
    if (metricType === 'time') return lang === 'en' ? 'sec' : 'сек';
    if (metricType === 'points' || metricType === 'vote') return lang === 'en' ? 'pts' : 'бал.';
    return '';
  };

  const formatSeasonMode = (mode?: unknown): string => {
    const m = String(mode ?? '');
    if (m === 'sum') return t.admin.auditModeSum;
    if (m === 'avg' || m === 'average') return t.admin.auditModeAvg;
    if (m === 'best_n') return t.admin.auditModeBestN;
    if (m === 'drop_worst') return t.admin.auditModeDropWorst;
    if (m === 'formula') return t.admin.auditModeFormula;
    return m;
  };

  const formatAuditStateSide = (
    log: AuditLogRow,
    raw: string | null,
    isOldSide: boolean,
  ): string => {
    const obj = parseAuditJson(raw);
    if (!obj) {
      if (!raw || !raw.trim()) {
        return isOldSide ? t.admin.auditEmptyBefore : '—';
      }
      if (raw.trim().startsWith('{') || raw.trim().startsWith('[')) {
        return t.admin.auditOtherChange;
      }
      return String(raw);
    }

    if (log.entity === 'result') {
      const val = obj.metric_value ?? obj.value;
      const note = typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim() : null;
      const unit = getMetricUnitSuffix(log.metric_type);
      const parts: string[] = [];
      if (val !== undefined && val !== null) {
        parts.push(`${val}${unit ? ` ${unit}` : ''}`);
      }
      if (note) {
        parts.push(`${t.admin.auditNoteWord}: «${note}»`);
      }
      return parts.length > 0 ? parts.join(' · ') : t.admin.auditEmptyBefore;
    }

    if (log.entity === 'stage_adjustment') {
      const score = obj.adjustedScore ?? obj.adjusted_score;
      const place = obj.manualPlace ?? obj.manual_place;
      const note = typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim() : null;
      const parts: string[] = [];
      if (score !== undefined && score !== null) {
        parts.push(`${t.admin.auditScoreWord}: ${score}`);
      }
      if (place !== undefined && place !== null) {
        parts.push(`${t.admin.auditPlaceWord}: ${place}`);
      }
      if (note) {
        parts.push(`«${note}»`);
      }
      return parts.length > 0 ? parts.join(' · ') : t.admin.auditEmptyBefore;
    }

    if (log.entity === 'season_rule') {
      const ver = Number(obj.version ?? 0);
      if (ver === 0 && isOldSide && !obj.ruleDefinition) {
        return t.admin.auditEmptyBefore;
      }
      const def =
        obj.ruleDefinition && typeof obj.ruleDefinition === 'object'
          ? (obj.ruleDefinition as Record<string, unknown>)
          : null;
      const parts: string[] = [];
      if (ver > 0) parts.push(`${t.admin.auditVersionWord} ${ver}`);
      if (def?.mode) {
        let modeText = formatSeasonMode(def.mode);
        if (def.mode === 'best_n' && def.bestN) {
          modeText += ` (${def.bestN})`;
        } else if (def.mode === 'formula' && def.formula) {
          modeText += `: ${String(def.formula)}`;
        }
        parts.push(modeText);
      }
      if (def?.participationBonus) {
        parts.push(`+${def.participationBonus}`);
      }
      if (def?.allStagesBonus) {
        parts.push(`+${def.allStagesBonus}`);
      }
      return parts.length > 0 ? parts.join(' · ') : t.admin.auditEmptyBefore;
    }

    return t.admin.auditOtherChange;
  };

  const getAuditActionTitle = (log: AuditLogRow): string => {
    if (log.entity === 'result') {
      return log.action === 'CREATE' ? t.admin.auditResultCreate : t.admin.auditResultUpdate;
    }
    if (log.entity === 'stage_adjustment') {
      return log.action === 'CREATE' ? t.admin.auditAdjustCreate : t.admin.auditAdjustUpdate;
    }
    if (log.entity === 'season_rule') {
      return t.admin.auditRuleCreate;
    }
    return t.admin.auditOtherChange;
  };

  const handleModerateEvent = async (ev: EventItem) => {
    setError(null);
    setFeedback(null);
    const action = ev.status === 'hidden' || ev.status === 'cancelled' ? 'publish' : 'hide';
    try {
      await apiRequest(`/events/${ev.id}/${action}`, {method: 'POST'});
      setFeedback(
        action === 'hide'
          ? `${ev.title} (${t.admin.hidden})`
          : `${ev.title} (${t.admin.published})`,
      );
      loadAdmin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : lang === 'en' ? 'Moderation error' : 'Ошибка модерации');
    }
  };

  const handleCancelEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelEventTarget || lifecycleBusy) return;
    setLifecycleBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/events/${cancelEventTarget.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({reason: cancelEventReason.trim() || null}),
      });
      setFeedback(`${cancelEventTarget.title} (${t.admin.cancelled})`);
      setCancelEventTarget(null);
      setCancelEventReason('');
      loadAdmin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errSave);
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteEventTarget || lifecycleBusy) return;
    setLifecycleBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/events/${deleteEventTarget.id}`, {method: 'DELETE'});
      setFeedback(`${deleteEventTarget.title} — ${t.organizer.msgEventDeleted}`);
      setDeleteEventTarget(null);
      loadAdmin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.organizer.errSave);
    } finally {
      setLifecycleBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          {t.admin.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.admin.subtitle}</p>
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

      <TabsList>
        {[
          {id: 'users', label: `${t.admin.tabUsers} (${users.length})`},
          {id: 'catalog', label: `${t.admin.tabCatalog} (${events.length})`},
          {id: 'audit', label: `${t.admin.tabAudit} (${auditLogs.length})`},
        ].map((item) => (
          <TabsTrigger
            key={item.id}
            active={tab === item.id}
            onClick={() => setTab(item.id as typeof tab)}
          >
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {tab === 'users' && (
        <div key="tab-users" className="space-y-6 animate-ios-tab">
          <Card variant="framed" className="p-6">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-brand" />
              <h2 className="font-display text-base font-bold text-foreground">
                {t.admin.createTitle}
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t.admin.createSubtitle}</p>

            <form
              onSubmit={handleCreateUser}
              className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
            >
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                  {t.admin.nameLabel}
                </label>
                <Input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={t.admin.namePlaceholder}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                  {t.admin.emailLabel}
                </label>
                <Input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="staff@placefest.ru"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                  {t.admin.passLabel}
                </label>
                <Input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                  {t.admin.roleLabel}
                </label>
                <Select
                  value={newRoleCode}
                  onChange={(e) =>
                    setNewRoleCode(e.target.value as 'event_admin' | 'organizer' | 'judge')
                  }
                >
                  <option value="organizer">{t.admin.roleOptOrganizer}</option>
                  <option value="event_admin">{t.admin.roleOptAdmin}</option>
                  <option value="judge">{t.admin.roleOptJudge}</option>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                  {t.admin.eventScopeLabel}
                </label>
                <Select
                  value={newEventId}
                  onChange={(e) => setNewEventId(e.target.value)}
                >
                  <option value="">{t.admin.globalOnlyOpt}</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={String(ev.id)}>
                      {ev.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={creatingUser} className="w-full min-h-[42px]">
                  <UserPlus className="h-4 w-4" />
                  {creatingUser ? t.admin.creatingBtn : t.admin.createBtn}
                </Button>
              </div>
            </form>
          </Card>

          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>{t.admin.colUser}</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>{t.admin.colRole}</TableHead>
                  <TableHead>{t.admin.colTwoFa}</TableHead>
                  <TableHead>{t.admin.colStatus}</TableHead>
                  <TableHead className="text-right">{t.admin.colAction}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => {
                  const primaryRole = getPrimaryEditableRole(u);
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                        #{u.id}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {u.full_name}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{u.email}</TableCell>
                      <TableCell>
                        {u.isOwner ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-brand">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {t.admin.ownerProtected}
                          </span>
                        ) : (
                          <Select
                            aria-label={`${t.admin.colRole} — ${u.email}`}
                            value={primaryRole}
                            disabled={updatingRoleId === u.id}
                            onChange={(e) => handleChangeRole(u, e.target.value)}
                            className="min-h-[34px] py-1 text-xs w-auto min-w-[175px]"
                          >
                            <option value="participant">{t.admin.roleOptParticipant}</option>
                            <option value="organizer">{t.admin.roleOptOrganizer}</option>
                            <option value="event_admin">{t.admin.roleOptAdmin}</option>
                            <option value="judge">{t.admin.roleOptJudge}</option>
                            <option value="observer">{t.admin.roleOptObserver}</option>
                          </Select>
                        )}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">
                        {u.two_fa_enabled ? (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {t.admin.twoFaOn}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">{t.admin.twoFaOff}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">
                        {u.banned ? (
                          <span className="text-red-700 dark:text-red-400">{t.admin.banned}</span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {t.admin.active}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {u.id !== user.id && !u.isOwner && (
                          <Button
                            type="button"
                            size="sm"
                            variant={u.banned ? 'success' : 'destructive'}
                            onClick={() => handleBanToggle(u)}
                          >
                            {u.banned ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" /> {t.admin.unbanBtn}
                              </>
                            ) : (
                              <>
                                <Ban className="h-3.5 w-3.5" /> {t.admin.banBtn}
                              </>
                            )}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {tab === 'catalog' && (
        <Card key="tab-catalog" className="overflow-hidden animate-ios-tab">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.admin.colEvent}</TableHead>
                <TableHead>{t.admin.colFormatCity}</TableHead>
                <TableHead>{t.admin.colCatalogStatus}</TableHead>
                <TableHead className="text-right">{t.admin.colModeration}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((ev) => {
                const eventStarted = hasEventStarted(ev);
                return (
                  <TableRow key={ev.id}>
                    <TableCell className="font-semibold text-foreground">{ev.title}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {getFormatLabel(ev.format)} · {getCityName(ev)}
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      <div className="flex flex-wrap items-center gap-2">
                        <LifecycleBadge phase={getEventLifecycleState(ev).phase} kind="event" />
                        {ev.status === 'cancelled' ? (
                          <span className="text-red-700 dark:text-red-400">
                            {t.admin.cancelled}
                          </span>
                        ) : ev.status === 'published' ? (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {t.admin.published}
                          </span>
                        ) : (
                          <span className="text-brand">{t.admin.hidden}</span>
                        )}
                      </div>
                      {ev.status === 'cancelled' && ev.cancel_reason && (
                        <div className="mt-0.5 font-normal text-[11px] text-muted-foreground">
                          {ev.cancel_reason}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={ev.status === 'cancelled' && eventStarted}
                          onClick={() => handleModerateEvent(ev)}
                        >
                          {ev.status === 'hidden' || ev.status === 'cancelled' ? (
                            <>
                              <Eye className="h-3.5 w-3.5" /> {t.admin.showInCatalog}
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> {t.admin.hideFromCatalog}
                            </>
                          )}
                        </Button>
                        {ev.status !== 'cancelled' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={eventStarted || lifecycleBusy}
                            onClick={() => {
                              setCancelEventReason('');
                              setCancelEventTarget(ev);
                            }}
                            className="border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10"
                          >
                            <Ban className="h-3.5 w-3.5" /> {t.admin.cancelEventBtn}
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={eventStarted || lifecycleBusy}
                          onClick={() => setDeleteEventTarget(ev)}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> {t.admin.deleteEventBtn}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {tab === 'audit' && (
        <Card key="tab-audit" className="overflow-hidden animate-ios-tab">
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">{t.admin.colTime}</TableHead>
                <TableHead className="px-4">{t.admin.colEvent}</TableHead>
                <TableHead className="px-4">{t.admin.colActor}</TableHead>
                <TableHead className="px-4">{t.admin.colWhatDone}</TableHead>
                <TableHead className="px-4">{t.admin.colDiff}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.map((log) => {
                const beforeText = formatAuditStateSide(log, log.old_value, true);
                const afterText = formatAuditStateSide(log, log.new_value, false);
                const contextParts: string[] = [];
                if (log.stage_title) contextParts.push(log.stage_title);
                if (log.participant_name) {
                  contextParts.push(
                    log.team_name
                      ? `${log.participant_name} (${log.team_name})`
                      : log.participant_name,
                  );
                }
                return (
                  <TableRow key={log.id}>
                    <TableCell className="px-4 py-3 font-mono text-muted-foreground tabular-nums whitespace-nowrap">
                      <FileClock className="inline h-3.5 w-3.5 mr-1 text-muted-foreground" />
                      {log.created_at.slice(0, 19).replace('T', ' ')}
                    </TableCell>
                    <TableCell className="px-4 py-3 font-semibold text-foreground">
                      {log.event_title || `#${log.event_id}`}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-foreground/85">
                      <div>{log.actor_name}</div>
                      <div className="text-[11px] text-muted-foreground">{log.actor_email}</div>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="font-semibold text-brand">{getAuditActionTitle(log)}</div>
                      {contextParts.length > 0 && (
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {contextParts.join(' · ')}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3 tabular-nums">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-muted-foreground">{beforeText}</span>
                        <span aria-hidden="true" className="text-brand font-bold">
                          →
                        </span>
                        <span className="font-semibold text-foreground">{afterText}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog
        open={Boolean(cancelEventTarget)}
        onOpenChange={(o) => !o && setCancelEventTarget(null)}
      >
        <DialogContent className="max-w-md">
          {cancelEventTarget && (
            <form onSubmit={handleCancelEvent} className="space-y-4">
              <DialogHeader>
                <DialogTitle>{t.organizer.cancelEventModalTitle}</DialogTitle>
                <DialogDescription>{t.organizer.cancelEventModalDesc}</DialogDescription>
              </DialogHeader>
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground">
                {cancelEventTarget.title}
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                  {t.organizer.cancelReasonLabel}
                </label>
                <Textarea
                  rows={2}
                  value={cancelEventReason}
                  onChange={(e) => setCancelEventReason(e.target.value)}
                  placeholder={t.organizer.cancelReasonPlaceholder}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCancelEventTarget(null)}
                >
                  {t.organizer.cancelStageBtn}
                </Button>
                <Button type="submit" variant="destructive" disabled={lifecycleBusy}>
                  <Ban className="h-4 w-4" />
                  {t.organizer.confirmCancelBtn}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteEventTarget)}
        onOpenChange={(o) => !o && setDeleteEventTarget(null)}
      >
        <DialogContent className="max-w-md">
          {deleteEventTarget && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>{t.organizer.deleteEventModalTitle}</DialogTitle>
                <DialogDescription>{t.organizer.deleteEventModalDesc}</DialogDescription>
              </DialogHeader>
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground">
                {deleteEventTarget.title}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteEventTarget(null)}
                >
                  {t.organizer.cancelStageBtn}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={lifecycleBusy}
                  onClick={handleDeleteEvent}
                >
                  <Trash2 className="h-4 w-4" />
                  {t.organizer.confirmDeleteBtn}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
