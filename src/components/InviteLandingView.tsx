import {AlertTriangle, CheckCircle2, Users} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {formatDateRu} from '../i18n/ru';
import {ApiError, apiRequest} from '../lib/api';
import type {AuthUser, EventItem, FormFieldItem} from '../types';
import {ApplicationModal} from './ApplicationModal';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Card} from './ui/card';

interface InviteLandingViewProps {
  token: string;
  user: AuthUser | null;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onOpenAuth: () => void;
  onDone: (eventId: number) => void;
}

interface InviteData {
  invite: {
    event_id: number;
    event_title: string;
    team_name: string;
    captain_name: string;
    expires_at: string;
    usage_limit: number;
    used_count: number;
    members_count: number;
    team_limit: number;
  };
  valid: boolean;
  reason: string | null;
}

export const InviteLandingView: React.FC<InviteLandingViewProps> = ({
  token,
  user,
  onAuthenticated,
  onOpenAuth,
  onDone,
}) => {
  const [data, setData] = useState<InviteData | null>(null);
  const [eventDetail, setEventDetail] = useState<{
    event: EventItem;
    fields: FormFieldItem[];
  } | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<InviteData>(`/invites/${encodeURIComponent(token)}`)
      .then(async (res) => {
        setData(res);
        const ev = await apiRequest<{event: EventItem; fields: FormFieldItem[]}>(
          `/events/${res.invite.event_id}`,
        );
        setEventDetail(ev);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Ссылка недействительна'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleDirectAccept = async () => {
    if (!data) return;
    setError(null);
    try {
      await apiRequest(`/invites/${encodeURIComponent(token)}/accept`, {
        method: 'POST',
      });
      onDone(data.invite.event_id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось принять приглашение');
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-sm text-muted-foreground">Проверка приглашения...</div>
    );
  }

  if (error && !data) {
    return (
      <Alert variant="destructive" className="mx-auto max-w-lg">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!data) return null;

  return (
    <Card className="mx-auto max-w-xl p-6 sm:p-8 space-y-5">
      <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand">
        <Users className="h-4 w-4" />
        Приглашение в команду
      </div>
      <h1 className="text-2xl font-extrabold text-foreground">
        Команда «{data.invite.team_name}»
      </h1>
      <p className="text-sm text-muted-foreground">
        Мероприятие: <strong className="text-foreground">{data.invite.event_title}</strong>
        <br />
        Капитан команды: <strong className="text-foreground">{data.invite.captain_name}</strong>
        <br />
        Состав:{' '}
        <span className="font-mono tabular-nums">
          {data.invite.members_count}/{data.invite.team_limit}
        </span>{' '}
        · Срок действия до {formatDateRu(data.invite.expires_at)}
      </p>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!data.valid ? (
        <Alert variant="warning">
          <AlertDescription>
            Присоединение невозможно: {data.reason}
          </AlertDescription>
        </Alert>
      ) : (
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button
            type="button"
            variant="default"
            size="lg"
            onClick={() => setApplyOpen(true)}
            className="flex-1"
          >
            <CheckCircle2 className="h-4 w-4" />
            Подать заявку в команду
          </Button>
          {user && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleDirectAccept}
            >
              Принять инвайт сразу
            </Button>
          )}
        </div>
      )}

      {eventDetail && (
        <ApplicationModal
          open={applyOpen}
          onClose={() => setApplyOpen(false)}
          event={eventDetail.event}
          fields={eventDetail.fields}
          user={user}
          inviteContext={{
            token,
            teamName: data.invite.team_name,
            captainName: data.invite.captain_name,
          }}
          onOpenLogin={() => {
            setApplyOpen(false);
            onOpenAuth();
          }}
          onSuccess={(authUpdate) => {
            if (authUpdate) {
              onAuthenticated(authUpdate.token, authUpdate.user);
            }
            onDone(data.invite.event_id);
          }}
        />
      )}
    </Card>
  );
};
