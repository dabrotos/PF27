import {Ban, CheckCircle2, Eye, EyeOff, FileClock, ShieldCheck} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest} from '../lib/api';
import type {AuthUser, EventItem} from '../types';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Card} from './ui/card';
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
  created_at: string;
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

  const handleModerateEvent = async (ev: EventItem) => {
    setError(null);
    const action = ev.status === 'hidden' ? 'publish' : 'hide';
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
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>{t.admin.colUser}</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>{t.admin.colStatus}</TableHead>
                <TableHead className="text-right">{t.admin.colAction}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                    #{u.id}
                  </TableCell>
                  <TableCell className="font-semibold text-foreground">
                    {u.full_name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-xs font-semibold">
                    {u.banned ? (
                      <span className="text-red-700 dark:text-red-400">{t.admin.banned}</span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">{t.admin.active}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {u.id !== user.id && (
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
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {tab === 'catalog' && (
        <Card className="overflow-hidden">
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
              {events.map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell className="font-semibold text-foreground">{ev.title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {getFormatLabel(ev.format)} · {getCityName(ev)}
                  </TableCell>
                  <TableCell className="text-xs font-semibold">
                    {ev.status === 'published' ? (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {t.admin.published}
                      </span>
                    ) : (
                      <span className="text-brand">{t.admin.hidden}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleModerateEvent(ev)}
                    >
                      {ev.status === 'hidden' ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> {t.admin.showInCatalog}
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> {t.admin.hideFromCatalog}
                        </>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {tab === 'audit' && (
        <Card className="overflow-hidden">
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">{t.admin.colTime}</TableHead>
                <TableHead className="px-4">{t.admin.colEvent}</TableHead>
                <TableHead className="px-4">{t.admin.colActor}</TableHead>
                <TableHead className="px-4">{t.admin.colAction}</TableHead>
                <TableHead className="px-4">{t.admin.colDiff}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="px-4 py-3 font-mono text-muted-foreground tabular-nums whitespace-nowrap">
                    <FileClock className="inline h-3.5 w-3.5 mr-1 text-muted-foreground" />
                    {log.created_at.slice(0, 19).replace('T', ' ')}
                  </TableCell>
                  <TableCell className="px-4 py-3 font-semibold text-foreground">
                    {log.event_title || `#${log.event_id}`}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-foreground/85">
                    {log.actor_name} ({log.actor_email})
                  </TableCell>
                  <TableCell className="px-4 py-3 font-mono text-brand">
                    {log.entity} · {log.action}
                  </TableCell>
                  <TableCell className="px-4 py-3 font-mono text-muted-foreground">
                    {log.old_value ? `${log.old_value} → ` : ''}
                    {log.new_value}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};
