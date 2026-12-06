import {Ban, CheckCircle2, Eye, EyeOff, FileClock, ShieldCheck} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {FORMAT_LABELS} from '../i18n/ru';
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
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Ошибка загрузки'));
  };

  useEffect(() => {
    loadAdmin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isOwner]);

  if (!user || !isOwner) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <ShieldCheck className="mx-auto h-8 w-8 text-brand" />
        <h1 className="mt-3 text-xl font-bold text-foreground">
          Панель владельца портала
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Доступно только владельцу портала (бан пользователей, модерация каталога и аудит изменений результатов).
        </p>
        <Button type="button" size="lg" onClick={onOpenOwnerClaim} className="mt-5">
          Войти / назначить владельца портала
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
          ? `Пользователь ${targetUser.email} разблокирован`
          : `Пользователь ${targetUser.email} заблокирован`,
      );
      loadAdmin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка');
    }
  };

  const handleModerateEvent = async (ev: EventItem) => {
    setError(null);
    const action = ev.status === 'hidden' ? 'publish' : 'hide';
    try {
      await apiRequest(`/events/${ev.id}/${action}`, {method: 'POST'});
      setFeedback(
        action === 'hide'
          ? `Мероприятие «${ev.title}» скрыто из каталога`
          : `Мероприятие «${ev.title}» возвращено в каталог`,
      );
      loadAdmin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка модерации');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          Администрирование портала
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Управление пользователями, модерация публичного каталога и сквозной аудит изменений результатов.
        </p>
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
          {id: 'users', label: `Пользователи (${users.length})`},
          {id: 'catalog', label: `Модерация каталога (${events.length})`},
          {id: 'audit', label: `Аудит результатов (${auditLogs.length})`},
        ].map((t) => (
          <TabsTrigger
            key={t.id}
            active={tab === t.id}
            onClick={() => setTab(t.id as typeof tab)}
          >
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {tab === 'users' && (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Пользователь</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="text-right">Действие</TableHead>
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
                      <span className="text-red-700 dark:text-red-400">Заблокирован</span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">Активен</span>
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
                            <CheckCircle2 className="h-3.5 w-3.5" /> Разбанить
                          </>
                        ) : (
                          <>
                            <Ban className="h-3.5 w-3.5" /> Забанить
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
                <TableHead>Мероприятие</TableHead>
                <TableHead>Формат · Город</TableHead>
                <TableHead>Статус в каталоге</TableHead>
                <TableHead className="text-right">Модерация</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell className="font-semibold text-foreground">{ev.title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {FORMAT_LABELS[ev.format]} · {ev.city_name}
                  </TableCell>
                  <TableCell className="text-xs font-semibold">
                    {ev.status === 'published' ? (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        Опубликовано
                      </span>
                    ) : (
                      <span className="text-brand">Скрыто</span>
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
                          <Eye className="h-3.5 w-3.5" /> Показать в каталоге
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Скрыть из каталога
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
                <TableHead className="px-4">Время</TableHead>
                <TableHead className="px-4">Мероприятие</TableHead>
                <TableHead className="px-4">Кто изменил</TableHead>
                <TableHead className="px-4">Действие</TableHead>
                <TableHead className="px-4">Было → Стало</TableHead>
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
