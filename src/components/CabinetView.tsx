import {
  Bell,
  BellRing,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest, setAuthToken} from '../lib/api';
import {
  getCurrentPushSubscription,
  isIOSDevice,
  isStandalonePWA,
  isWebPushSupported,
  subscribeCurrentBrowserToWebPush,
  unsubscribeCurrentBrowserFromWebPush,
} from '../lib/webPush';
import type {ApplicationRow, AuthUser, UserRolesPayload} from '../types';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Card} from './ui/card';
import {Input, Select} from './ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import {TabsList, TabsTrigger} from './ui/tabs';

interface CabinetViewProps {
  user: AuthUser | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onSelectEvent: (eventId: number) => void;
  onOpenOrganizer: (eventId: number) => void;
  onCreateEvent: () => void;
  onOpenJudging: (eventId: number) => void;
  onOpenAdmin?: () => void;
  onOpenTwoFa: (mode: 'setup' | 'disable') => void;
  onUserUpdated: () => void;
}

interface NotificationItem {
  id: number;
  type: string;
  channel?: string;
  subject: string;
  body: string;
  sent_at: string;
}

type MessengerProvider = 'telegram' | 'max' | 'vk';

interface MessengerProviderStatus {
  provider: MessengerProvider;
  configured: boolean;
  publicHandle: string | null;
}

interface UserMessengerLink {
  id: number;
  provider: MessengerProvider;
  external_chat_id: string;
  external_username: string | null;
  enabled: number;
}

interface LinkDraft {
  provider: MessengerProvider;
  token: string;
  command: string;
  deepLinkUrl: string | null;
  expiresAt: string;
}

interface OwnerEmailConfig {
  activeProvider: 'brevo' | 'resend' | 'smtp' | 'none';
  preferredProvider: string;
  configured: boolean;
  hasBrevoKey: boolean;
  hasResendKey: boolean;
  hasSmtpPass: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpFrom: string;
  smtpReplyTo: string;
  smtpArchiveBcc: string;
  imapSaveSent: boolean;
  imapHost: string;
  imapEffectiveHost: string;
  imapPort: number;
  imapSecure: boolean;
  imapUser: string;
  hasImapPass: boolean;
  imapSentFolder: string;
  imapConfigured: boolean;
}

interface OwnerEmailLogItem {
  id: number;
  recipient_email: string;
  type: string;
  subject: string;
  event_id: number | null;
  delivery_status: string;
  delivery_provider: string | null;
  delivery_error: string | null;
  imap_saved: number;
  sent_at: string;
}

interface OwnerMessengersConfig {
  telegram: {
    configured: boolean;
    publicHandle: string;
    hasWebhookSecret: boolean;
    apiBaseUrl?: string;
    webhookPublicUrl?: string;
    hasRelaySecret?: boolean;
  };
  max: {configured: boolean; publicHandle: string; hasWebhookSecret: boolean};
  vk: {
    configured: boolean;
    publicHandle: string;
    groupId: string;
    hasConfirmationCode: boolean;
    hasCallbackSecret: boolean;
  };
}

interface OwnerWebPushStatus {
  configured: boolean;
  source: 'env' | 'db' | 'none';
  subject: string;
  publicKeyPreview: string;
  totalSubscriptions: number;
  activeSubscriptions: number;
  usersWithPush: number;
}

interface OwnerPushLogItem {
  id: number;
  recipient_email: string;
  type: string;
  subject: string;
  event_id: number | null;
  delivery_status: string;
  delivery_error: string | null;
  sent_at: string;
}

interface OwnerIntegrationsStatus {
  email: OwnerEmailConfig;
  messengers: OwnerMessengersConfig;
  webPush?: OwnerWebPushStatus;
}

interface TeamDetail {
  team: {id: number; event_id: number; name: string; captain_user_id: number};
  members: Array<{
    id: number;
    user_id: number;
    full_name: string;
    email: string;
    source: string;
  }>;
  invites: Array<{
    id: number;
    token: string;
    expires_at: string;
    usage_limit: number;
    used_count: number;
  }>;
}

export const CabinetView: React.FC<CabinetViewProps> = ({
  user,
  onOpenAuth,
  onLogout,
  onSelectEvent,
  onOpenOrganizer,
  onCreateEvent,
  onOpenJudging,
  onOpenAdmin,
  onOpenTwoFa,
  onUserUpdated,
}) => {
  const {
    t,
    formatDate,
    getFormatLabel,
    getAppStatusLabel,
    getRoleLabel,
    getCityName,
  } = useLanguage();

  const [roles, setRoles] = useState<UserRolesPayload | null>(null);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [teamDetails, setTeamDetails] = useState<Record<number, TeamDetail>>({});
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResending, setVerifyResending] = useState(false);
  const [verifyCooldown, setVerifyCooldown] = useState(0);
  const [newTeamInput, setNewTeamInput] = useState<Record<number, string>>({});
  const [inviteLimit, setInviteLimit] = useState(5);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [messengerProviders, setMessengerProviders] = useState<
    Record<MessengerProvider, MessengerProviderStatus> | null
  >(null);
  const [messengerLinks, setMessengerLinks] = useState<UserMessengerLink[]>([]);
  const [linkDrafts, setLinkDrafts] = useState<Partial<Record<MessengerProvider, LinkDraft>>>({});
  const [messengerBusy, setMessengerBusy] = useState<string | null>(null);

  const [ownerIntStatus, setOwnerIntStatus] = useState<OwnerIntegrationsStatus | null>(null);
  const [ownerIntTab, setOwnerIntTab] = useState<'bots' | 'email' | 'push'>('bots');
  const [ownerIntSaving, setOwnerIntSaving] = useState(false);
  const [ownerSyncingWebhooks, setOwnerSyncingWebhooks] = useState(false);
  const [ownerTestingEmail, setOwnerTestingEmail] = useState(false);
  const [ownerTestingPush, setOwnerTestingPush] = useState(false);
  const [ownerRegeningPushKeys, setOwnerRegeningPushKeys] = useState(false);
  const [pushSupported] = useState(() => isWebPushSupported());
  const [pushIsIOSNeedsInstall] = useState(() => isIOSDevice() && !isStandalonePWA());
  const [pushPermission, setPushPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default',
  );
  const [pushSubscribedHere, setPushSubscribedHere] = useState(false);
  const [pushAccountDevicesCount, setPushAccountDevicesCount] = useState(0);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushLogs, setPushLogs] = useState<OwnerPushLogItem[]>([]);
  const [pushLogsLoading, setPushLogsLoading] = useState(false);
  const [ownerPushTarget, setOwnerPushTarget] = useState<'me' | 'user' | 'all'>('me');
  const [ownerPushTargetEmail, setOwnerPushTargetEmail] = useState('');
  const [ownerPushTitle, setOwnerPushTitle] = useState('');
  const [ownerPushBody, setOwnerPushBody] = useState('');
  const [webhookBaseUrl, setWebhookBaseUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : '',
  );
  const [webhookSyncResult, setWebhookSyncResult] = useState<Record<
    string,
    {ok: boolean; detail: string}
  > | null>(null);

  const [tgUsername, setTgUsername] = useState('');
  const [tgToken, setTgToken] = useState('');
  const [tgWebhookSecret, setTgWebhookSecret] = useState('');
  const [tgApiBaseUrl, setTgApiBaseUrl] = useState('');
  const [tgWebhookPublicUrl, setTgWebhookPublicUrl] = useState('');
  const [tgRelaySecret, setTgRelaySecret] = useState('');
  const [maxUsername, setMaxUsername] = useState('');
  const [maxToken, setMaxToken] = useState('');
  const [maxWebhookSecret, setMaxWebhookSecret] = useState('');
  const [vkScreenName, setVkScreenName] = useState('');
  const [vkGroupId, setVkGroupId] = useState('');
  const [vkToken, setVkToken] = useState('');
  const [vkConfirmCode, setVkConfirmCode] = useState('');
  const [vkCallbackSecret, setVkCallbackSecret] = useState('');

  const [emailPreferredProvider, setEmailPreferredProvider] = useState('auto');
  const [brevoKey, setBrevoKey] = useState('');
  const [resendKey, setResendKey] = useState('');
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('');
  const [smtpReplyTo, setSmtpReplyTo] = useState('');
  const [smtpArchiveBcc, setSmtpArchiveBcc] = useState('');
  const [imapSaveSent, setImapSaveSent] = useState(true);
  const [imapHost, setImapHost] = useState('');
  const [imapPort, setImapPort] = useState('993');
  const [imapSecure, setImapSecure] = useState(true);
  const [imapUser, setImapUser] = useState('');
  const [imapPass, setImapPass] = useState('');
  const [imapSentFolder, setImapSentFolder] = useState('');
  const [emailLogs, setEmailLogs] = useState<OwnerEmailLogItem[]>([]);
  const [emailLogsLoading, setEmailLogsLoading] = useState(false);
  const [testEmailTo, setTestEmailTo] = useState(user?.email || '');

  const hydrateOwnerForm = (data: OwnerIntegrationsStatus) => {
    setOwnerIntStatus(data);
    setTgUsername(data.messengers.telegram.publicHandle || '');
    setTgApiBaseUrl(data.messengers.telegram.apiBaseUrl || '');
    setTgWebhookPublicUrl(data.messengers.telegram.webhookPublicUrl || '');
    setMaxUsername(data.messengers.max.publicHandle || '');
    setVkScreenName(data.messengers.vk.publicHandle || '');
    setVkGroupId(data.messengers.vk.groupId || '');

    setEmailPreferredProvider(data.email.preferredProvider || 'auto');
    setSmtpHost(data.email.smtpHost || '');
    setSmtpPort(String(data.email.smtpPort || 587));
    setSmtpSecure(Boolean(data.email.smtpSecure));
    setSmtpUser(data.email.smtpUser || '');
    setSmtpFrom(data.email.smtpFrom || '');
    setSmtpReplyTo(data.email.smtpReplyTo || '');
    setSmtpArchiveBcc(data.email.smtpArchiveBcc || '');
    setImapSaveSent(data.email.imapSaveSent !== false);
    setImapHost(data.email.imapHost || '');
    setImapPort(String(data.email.imapPort || 993));
    setImapSecure(data.email.imapSecure !== false);
    setImapUser(data.email.imapUser || '');
    setImapSentFolder(data.email.imapSentFolder || '');
  };

  const loadOwnerEmailLogs = async () => {
    setEmailLogsLoading(true);
    try {
      const res = await apiRequest<{items: OwnerEmailLogItem[]}>('/admin/integrations/email/logs');
      setEmailLogs(res.items || []);
    } catch {
      // ignore log fetch error in UI
    } finally {
      setEmailLogsLoading(false);
    }
  };

  const loadOwnerPushLogs = async () => {
    setPushLogsLoading(true);
    try {
      const res = await apiRequest<{items: OwnerPushLogItem[]}>('/admin/integrations/push/logs');
      setPushLogs(res.items || []);
    } catch {
      // ignore log fetch error in UI
    } finally {
      setPushLogsLoading(false);
    }
  };

  const refreshPushState = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPushPermission(Notification.permission);
    }
    try {
      const [localSub, serverSubs] = await Promise.all([
        getCurrentPushSubscription().catch(() => null),
        apiRequest<{count: number}>('/users/me/push-subscriptions').catch(() => null),
      ]);
      setPushSubscribedHere(Boolean(localSub));
      if (serverSubs) {
        setPushAccountDevicesCount(serverSubs.count || 0);
      }
    } catch {
      // ignore push probe errors
    }
  };

  const loadCabinet = async () => {
    if (!user) return;
    try {
      const [meRes, appsRes, teamsRes, msgRes] = await Promise.all([
        apiRequest<UserRolesPayload & {notifications: NotificationItem[]}>('/users/me'),
        apiRequest<{items: ApplicationRow[]}>('/users/me/applications'),
        apiRequest<{items: TeamDetail[]}>('/users/me/teams'),
        apiRequest<{
          providers: Record<MessengerProvider, MessengerProviderStatus>;
          links: UserMessengerLink[];
        }>('/users/me/messengers').catch(() => null),
      ]);
      setRoles({
        globalRoles: meRes.globalRoles,
        eventRoles: meRes.eventRoles,
        participationRoles: meRes.participationRoles,
      });
      setNotifications(meRes.notifications || []);
      setApplications(appsRes.items);
      if (msgRes) {
        setMessengerProviders(msgRes.providers);
        setMessengerLinks(msgRes.links || []);
      }
      void refreshPushState();

      if (meRes.globalRoles.some((r) => r.role_code === 'owner')) {
        const ownerRes = await apiRequest<OwnerIntegrationsStatus>(
          '/admin/integrations/status',
        ).catch(() => null);
        if (ownerRes) {
          hydrateOwnerForm(ownerRes);
        }
        void loadOwnerEmailLogs();
        void loadOwnerPushLogs();
      } else {
        setOwnerIntStatus(null);
        setEmailLogs([]);
        setPushLogs([]);
      }

      const teamsMap: Record<number, TeamDetail> = {};
      for (const td of teamsRes.items || []) {
        teamsMap[td.team.id] = td;
      }
      setTeamDetails(teamsMap);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    }
  };

  useEffect(() => {
    loadCabinet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (verifyCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setVerifyCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [verifyCooldown]);

  const hasPendingBotDrafts = Object.keys(linkDrafts).length > 0;
  useEffect(() => {
    if (!user?.id || !hasPendingBotDrafts) return;
    const timer = window.setInterval(async () => {
      try {
        const msgRes = await apiRequest<{
          providers: Record<MessengerProvider, MessengerProviderStatus>;
          links: UserMessengerLink[];
        }>('/users/me/messengers');
        setMessengerProviders(msgRes.providers);
        const nextLinks = msgRes.links || [];
        setMessengerLinks(nextLinks);
        setLinkDrafts((prev) => {
          let changed = false;
          const copy = {...prev};
          for (const l of nextLinks) {
            if (copy[l.provider]) {
              delete copy[l.provider];
              changed = true;
            }
          }
          return changed ? copy : prev;
        });
      } catch {
        // ignore transient poll error
      }
    }, 3_500);
    return () => window.clearInterval(timer);
  }, [user?.id, hasPendingBotDrafts]);

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">{t.cabinet.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.cabinet.guestDesc}</p>
        <Button type="button" size="lg" onClick={onOpenAuth} className="mt-5">
          {t.cabinet.guestBtn}
        </Button>
      </Card>
    );
  }

  const handleSubmitDraft = async (appId: number) => {
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/applications/${appId}/submit`, {method: 'POST'});
      setFeedback(t.cabinet.msgDraftSubmitted);
      loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errSubmit);
    }
  };

  const handleCreateInvite = async (eventId: number) => {
    setError(null);
    try {
      const res = await apiRequest<{token: string; expiresAt: string}>(
        `/events/${eventId}/invites`,
        {
          method: 'POST',
          body: JSON.stringify({usageLimit: inviteLimit}),
        },
      );
      setFeedback(
        `${t.cabinet.msgInviteCreated} ${res.token} (${t.cabinet.msgValidUntil} ${formatDate(res.expiresAt)})`,
      );
      loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errInvite);
    }
  };

  const handleKickMember = async (teamId: number, memberUserId: number) => {
    setError(null);
    try {
      await apiRequest(`/teams/${teamId}/members/${memberUserId}`, {
        method: 'DELETE',
      });
      setFeedback(t.cabinet.msgKicked);
      loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errKick);
    }
  };

  const handleLeaveOrSwitchTeam = async (teamId: number, newName?: string) => {
    setError(null);
    try {
      await apiRequest(`/teams/${teamId}/leave`, {
        method: 'POST',
        body: JSON.stringify({newTeamName: newName || undefined}),
      });
      setFeedback(newName ? `${t.cabinet.msgSwitched} «${newName}»` : t.cabinet.msgLeft);
      loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errSwitch);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await apiRequest('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({code: verifyCode.replace(/\D/g, '').slice(0, 6)}),
      });
      setFeedback(t.cabinet.msgEmailOk);
      setVerifyCode('');
      onUserUpdated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errVerify);
    }
  };

  const handleResendVerifyEmail = async () => {
    setError(null);
    setFeedback(null);
    setVerifyResending(true);
    try {
      const res = await apiRequest<{
        ok: boolean;
        sent?: boolean;
        alreadyVerified?: boolean;
        cooldownSeconds?: number;
      }>('/auth/verify-email/resend', {method: 'POST'});
      if (res.alreadyVerified) {
        setFeedback(t.cabinet.msgEmailOk);
        onUserUpdated();
        return;
      }
      setFeedback(res.sent ? t.cabinet.verifyResentOk : t.cabinet.verifyResentInbox);
      setVerifyCooldown(res.cooldownSeconds || 45);
      await loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errVerify);
    } finally {
      setVerifyResending(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (newPassword.length < 6) {
      setError(t.cabinet.errPasswordShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t.cabinet.errPasswordMismatch);
      return;
    }
    if (newPassword === currentPassword) {
      setError(t.cabinet.errPasswordSame);
      return;
    }

    setChangingPassword(true);
    try {
      const res = await apiRequest<{ok: boolean; token?: string; message?: string}>(
        '/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({currentPassword, newPassword}),
        },
      );
      if (res.token) {
        setAuthToken(res.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback(res.message || t.cabinet.msgPasswordChanged);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errPasswordChange);
    } finally {
      setChangingPassword(false);
    }
  };

  const handleGenerateBotLink = async (provider: MessengerProvider) => {
    setError(null);
    setFeedback(null);
    setMessengerBusy(provider);
    try {
      const res = await apiRequest<LinkDraft>('/users/me/messengers/link-token', {
        method: 'POST',
        body: JSON.stringify({provider}),
      });
      setLinkDrafts((prev) => ({...prev, [provider]: res}));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setMessengerBusy(null);
    }
  };

  const handleToggleBot = async (provider: MessengerProvider, enabled: boolean) => {
    setError(null);
    setMessengerBusy(provider);
    try {
      await apiRequest(`/users/me/messengers/${provider}`, {
        method: 'PATCH',
        body: JSON.stringify({enabled}),
      });
      await loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setMessengerBusy(null);
    }
  };

  const handleTestBot = async (provider: MessengerProvider) => {
    setError(null);
    setFeedback(null);
    setMessengerBusy(provider);
    try {
      await apiRequest(`/users/me/messengers/${provider}/test`, {method: 'POST'});
      setFeedback(t.cabinet.messengerTestSent);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setMessengerBusy(null);
    }
  };

  const handleDisconnectBot = async (provider: MessengerProvider) => {
    setError(null);
    setMessengerBusy(provider);
    try {
      await apiRequest(`/users/me/messengers/${provider}`, {method: 'DELETE'});
      setLinkDrafts((prev) => {
        if (!prev[provider]) return prev;
        const copy = {...prev};
        delete copy[provider];
        return copy;
      });
      await loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setMessengerBusy(null);
    }
  };

  const handleSaveOwnerBots = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setOwnerIntSaving(true);
    try {
      const res = await apiRequest<{ok: boolean; messengers: OwnerMessengersConfig}>(
        '/admin/integrations/messengers',
        {
          method: 'PUT',
          body: JSON.stringify({
            telegram: {
              username: tgUsername,
              apiBaseUrl: tgApiBaseUrl,
              webhookPublicUrl: tgWebhookPublicUrl,
              ...(tgToken.trim() ? {token: tgToken.trim()} : {}),
              ...(tgWebhookSecret.trim() ? {webhookSecret: tgWebhookSecret.trim()} : {}),
              ...(tgRelaySecret.trim() ? {relaySecret: tgRelaySecret.trim()} : {}),
            },
            max: {
              username: maxUsername,
              ...(maxToken.trim() ? {token: maxToken.trim()} : {}),
              ...(maxWebhookSecret.trim() ? {webhookSecret: maxWebhookSecret.trim()} : {}),
            },
            vk: {
              screenName: vkScreenName,
              groupId: vkGroupId,
              ...(vkToken.trim() ? {token: vkToken.trim()} : {}),
              ...(vkConfirmCode.trim() ? {confirmationCode: vkConfirmCode.trim()} : {}),
              ...(vkCallbackSecret.trim() ? {callbackSecret: vkCallbackSecret.trim()} : {}),
            },
          }),
        },
      );
      setTgToken('');
      setTgWebhookSecret('');
      setTgRelaySecret('');
      setMaxToken('');
      setMaxWebhookSecret('');
      setVkToken('');
      setVkConfirmCode('');
      setVkCallbackSecret('');
      if (ownerIntStatus) {
        setOwnerIntStatus({...ownerIntStatus, messengers: res.messengers});
      }
      setFeedback(t.cabinet.ownerIntBotsSaved);
      await loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setOwnerIntSaving(false);
    }
  };

  const handleClearOwnerBotSecret = async (
    payload: Record<string, Record<string, boolean>>,
  ) => {
    setError(null);
    setFeedback(null);
    setOwnerIntSaving(true);
    try {
      await apiRequest('/admin/integrations/messengers', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setFeedback(t.cabinet.ownerIntBotsSaved);
      await loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setOwnerIntSaving(false);
    }
  };

  const handleSyncWebhooks = async () => {
    setError(null);
    setFeedback(null);
    setOwnerSyncingWebhooks(true);
    try {
      const res = await apiRequest<{
        ok: boolean;
        result: Record<string, {ok: boolean; detail: string}>;
      }>('/admin/integrations/sync-webhooks', {
        method: 'POST',
        body: JSON.stringify({baseUrl: webhookBaseUrl}),
      });
      setWebhookSyncResult(res.result);
      setFeedback(t.cabinet.ownerIntSyncDone);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setOwnerSyncingWebhooks(false);
    }
  };

  const handleSaveOwnerEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setOwnerIntSaving(true);
    try {
      const res = await apiRequest<{ok: boolean; email: OwnerEmailConfig}>(
        '/admin/integrations/email',
        {
          method: 'PUT',
          body: JSON.stringify({
            preferredProvider: emailPreferredProvider,
            ...(brevoKey.trim() ? {brevoApiKey: brevoKey.trim()} : {}),
            ...(resendKey.trim() ? {resendApiKey: resendKey.trim()} : {}),
            smtpHost,
            smtpPort: Number(smtpPort || 587),
            smtpSecure,
            smtpUser,
            ...(smtpPass.trim() ? {smtpPass: smtpPass.trim()} : {}),
            smtpFrom,
            smtpReplyTo,
            smtpArchiveBcc,
            imapSaveSent,
            imapHost,
            imapPort: Number(imapPort || 993),
            imapSecure,
            imapUser,
            ...(imapPass.trim() ? {imapPass: imapPass.trim()} : {}),
            imapSentFolder,
          }),
        },
      );
      setBrevoKey('');
      setResendKey('');
      setSmtpPass('');
      setImapPass('');
      if (ownerIntStatus) {
        setOwnerIntStatus({...ownerIntStatus, email: res.email});
      }
      setFeedback(t.cabinet.ownerIntEmailSaved);
      await loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setOwnerIntSaving(false);
    }
  };

  const handleClearOwnerEmailSecret = async (
    flag: 'clearBrevoKey' | 'clearResendKey' | 'clearSmtpPass' | 'clearImapPass',
  ) => {
    setError(null);
    setFeedback(null);
    setOwnerIntSaving(true);
    try {
      await apiRequest('/admin/integrations/email', {
        method: 'PUT',
        body: JSON.stringify({[flag]: true}),
      });
      setFeedback(t.cabinet.ownerIntEmailSaved);
      await loadCabinet();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setOwnerIntSaving(false);
    }
  };

  const handleSendOwnerTestEmail = async () => {
    setError(null);
    setFeedback(null);
    setOwnerTestingEmail(true);
    try {
      const res = await apiRequest<{
        ok: boolean;
        to: string;
        imapSaved?: boolean;
        imapError?: string | null;
      }>('/admin/integrations/test-email', {
        method: 'POST',
        body: JSON.stringify({to: testEmailTo || user.email}),
      });
      const imapNote = res.imapSaved
        ? ` ${t.cabinet.ownerIntTestEmailImapOk}`
        : res.imapError
          ? ` ${t.cabinet.ownerIntTestEmailImapWarn} ${res.imapError})`
          : '';
      setFeedback(`${t.cabinet.ownerIntTestEmailSent} ${res.to}${imapNote}`);
      void loadOwnerEmailLogs();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
      void loadOwnerEmailLogs();
    } finally {
      setOwnerTestingEmail(false);
    }
  };

  const handleEnableWebPush = async () => {
    setError(null);
    setFeedback(null);
    setPushBusy(true);
    try {
      await subscribeCurrentBrowserToWebPush();
      setFeedback(t.cabinet.webPushEnabledMsg);
      await refreshPushState();
      if (isOwner) {
        const ownerRes = await apiRequest<OwnerIntegrationsStatus>('/admin/integrations/status').catch(() => null);
        if (ownerRes) setOwnerIntStatus(ownerRes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.cabinet.errProfile);
      await refreshPushState();
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisableWebPush = async () => {
    setError(null);
    setFeedback(null);
    setPushBusy(true);
    try {
      await unsubscribeCurrentBrowserFromWebPush();
      setFeedback(t.cabinet.webPushDisabledMsg);
      await refreshPushState();
      if (isOwner) {
        const ownerRes = await apiRequest<OwnerIntegrationsStatus>('/admin/integrations/status').catch(() => null);
        if (ownerRes) setOwnerIntStatus(ownerRes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.cabinet.errProfile);
    } finally {
      setPushBusy(false);
    }
  };

  const handleSendMyTestPush = async () => {
    setError(null);
    setFeedback(null);
    setPushBusy(true);
    try {
      const res = await apiRequest<{ok: boolean; sent: number; total: number; removed: number}>(
        '/push/test',
        {method: 'POST'},
      );
      setFeedback(`${t.cabinet.webPushTestSentMsg} ${res.sent}/${res.total}`);
      if (isOwner) void loadOwnerPushLogs();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setPushBusy(false);
    }
  };

  const handleSendOwnerTestPush = async () => {
    setError(null);
    setFeedback(null);
    setOwnerTestingPush(true);
    try {
      const res = await apiRequest<{
        ok: boolean;
        sent: number;
        total: number;
        removed: number;
        errors?: string[];
        webPush?: OwnerWebPushStatus;
      }>('/admin/integrations/test-push', {
        method: 'POST',
        body: JSON.stringify({
          target: ownerPushTarget,
          targetEmail: ownerPushTarget === 'user' ? ownerPushTargetEmail.trim() : undefined,
          title: ownerPushTitle.trim() || t.cabinet.ownerIntPushTestTitleDefault,
          message: ownerPushBody.trim() || t.cabinet.ownerIntPushTestBodyDefault,
          url: '/',
        }),
      });
      if (res.webPush && ownerIntStatus) {
        setOwnerIntStatus({...ownerIntStatus, webPush: res.webPush});
      }
      setFeedback(
        `${t.cabinet.ownerIntPushTestSent} ${res.sent}/${res.total}` +
          (res.removed ? ` (удалено неактивных: ${res.removed})` : ''),
      );
      if (res.errors && res.errors.length > 0 && res.sent === 0) {
        setError(res.errors[0]);
      }
      void loadOwnerPushLogs();
      void refreshPushState();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
      void loadOwnerPushLogs();
    } finally {
      setOwnerTestingPush(false);
    }
  };

  const handleRegenerateVapidKeys = async () => {
    setError(null);
    setFeedback(null);
    setOwnerRegeningPushKeys(true);
    try {
      const res = await apiRequest<{ok: boolean; webPush: OwnerWebPushStatus}>(
        '/admin/integrations/push/regenerate-keys',
        {method: 'POST'},
      );
      if (ownerIntStatus) {
        setOwnerIntStatus({...ownerIntStatus, webPush: res.webPush});
      }
      setFeedback(t.cabinet.ownerIntPushRegenDone);
      await refreshPushState();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
    } finally {
      setOwnerRegeningPushKeys(false);
    }
  };

  const isOwner = Boolean(roles?.globalRoles.some((r) => r.role_code === 'owner'));

  const canCreateEvent = Boolean(
    roles &&
      (roles.globalRoles.some(
        (r) =>
          r.role_code === 'owner' ||
          r.role_code === 'organizer' ||
          r.role_code === 'event_admin',
      ) ||
        roles.eventRoles.some(
          (er) => er.role_code === 'event_admin' || er.role_code === 'organizer',
        )),
  );

  const isPrivilegedRole = Boolean(
    roles &&
      (roles.globalRoles.some((r) =>
        ['owner', 'event_admin', 'organizer', 'judge'].includes(r.role_code),
      ) ||
        roles.eventRoles.some((er) =>
          ['event_admin', 'organizer', 'judge'].includes(er.role_code),
        )),
  );

  return (
    <div className="space-y-8 animate-ios-tab">
      <Card
        variant="matte"
        interactive
        className="p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 animate-ios-card"
      >
        <div className="min-w-0 flex-1 break-words">
          <div className="font-mono text-xs font-semibold text-brand">
            {t.cabinet.badge}
          </div>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground break-words">
            {user.full_name}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-muted-foreground break-all">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                user.email_verified
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-brand font-semibold'
              }
            >
              {user.email_verified ? t.cabinet.emailVerified : t.cabinet.emailNotVerified}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
          <div className="flex items-center gap-4 sm:border-r sm:border-slate-900/12 dark:sm:border-white/20 sm:pr-4 text-left sm:text-right">
            <div>
              <div className="font-mono text-[11px] text-muted-foreground">
                {t.cabinet.appsStat}
              </div>
              <div className="font-display text-xl font-extrabold text-foreground tabular-nums">
                {applications.length}
              </div>
            </div>
            <div>
              <div className="font-mono text-[11px] text-muted-foreground">
                {t.cabinet.teamsStat}
              </div>
              <div className="font-display text-xl font-extrabold text-brand tabular-nums">
                {Object.keys(teamDetails).length}
              </div>
            </div>
          </div>
          {canCreateEvent && (
            <Button type="button" onClick={onCreateEvent}>
              <Plus className="h-4 w-4" />
              {t.cabinet.createEventBtn}
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onLogout}>
            <LogOut className="h-4 w-4" />
            {t.cabinet.logout}
          </Button>
        </div>
      </Card>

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

      {!user.email_verified && (
        <form
          onSubmit={handleVerifyEmail}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-primary/45 bg-primary/10 p-4"
        >
          <div className="text-xs text-foreground">
            <strong>{t.cabinet.verifyBannerTitle}</strong> {t.cabinet.verifyBannerDesc}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder={t.cabinet.verifyCodePlaceholder}
              className="min-h-[36px] w-32 py-1 text-center text-sm font-mono tracking-[0.2em]"
            />
            <Button type="submit" size="sm" disabled={verifyCode.length !== 6}>
              {t.cabinet.verifyBtn}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={verifyResending || verifyCooldown > 0}
              onClick={handleResendVerifyEmail}
            >
              {verifyCooldown > 0
                ? `${t.cabinet.verifyResendCooldown} ${verifyCooldown}s`
                : t.cabinet.verifyResendBtn}
            </Button>
          </div>
        </form>
      )}

      <Card variant="framed" className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-brand shrink-0" />
            <h2 className="font-display text-base font-bold text-foreground">
              {t.twoFa.cardTitle}
            </h2>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                user.two_fa_enabled
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : isPrivilegedRole
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              {user.two_fa_enabled ? t.twoFa.enabledStatus : t.twoFa.disabledStatus}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
            {isPrivilegedRole ? t.twoFa.cardDescPrivileged : t.twoFa.cardDescUser}
          </p>
        </div>

        <Button
          type="button"
          variant={user.two_fa_enabled ? 'outline' : 'default'}
          onClick={() => onOpenTwoFa(user.two_fa_enabled ? 'disable' : 'setup')}
          className="shrink-0"
        >
          <KeyRound className="h-4 w-4" />
          {user.two_fa_enabled ? t.twoFa.disableBtn : t.twoFa.enableBtn}
        </Button>
      </Card>

      <Card variant="framed" className="p-6 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-brand shrink-0" />
            <h2 className="font-display text-base font-bold text-foreground">
              {t.cabinet.passwordCardTitle}
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
            {user.is_demo ? t.cabinet.passwordDemoHint : t.cabinet.passwordCardDesc}
          </p>
        </div>

        {!user.is_demo && (
          <form onSubmit={handleChangePassword} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="cabinet-current-password"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  {t.cabinet.currentPasswordLabel}
                </label>
                <Input
                  id="cabinet-current-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="cabinet-new-password"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  {t.cabinet.newPasswordLabel}
                </label>
                <Input
                  id="cabinet-new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="cabinet-confirm-password"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  {t.cabinet.confirmPasswordLabel}
                </label>
                <Input
                  id="cabinet-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={changingPassword}>
                <Lock className="h-4 w-4" />
                {changingPassword ? t.cabinet.changingPasswordBtn : t.cabinet.changePasswordBtn}
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Card variant="framed" className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-brand shrink-0" />
              <h2 className="font-display text-base font-bold text-foreground">
                {t.cabinet.messengerCardTitle}
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
              {t.cabinet.messengerCardDesc}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadCabinet}
            className="shrink-0 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t.cabinet.messengerRefreshBtn}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {id: 'telegram', label: t.cabinet.messengerTelegram},
              {id: 'max', label: t.cabinet.messengerMax},
              {id: 'vk', label: t.cabinet.messengerVk},
            ] as const
          ).map((item) => {
            const link = messengerLinks.find((l) => l.provider === item.id);
            const status = messengerProviders?.[item.id];
            const draft = !link ? linkDrafts[item.id] : undefined;
            const isBusy = messengerBusy === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-border bg-muted/35 p-4 flex flex-col justify-between gap-3 min-w-0"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                      <MessageSquare className="h-4 w-4 text-brand shrink-0" />
                      {item.label}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        link
                          ? link.enabled
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {link
                        ? link.enabled
                          ? t.cabinet.messengerConnected
                          : t.cabinet.messengerPaused
                        : t.cabinet.messengerNotConnected}
                    </span>
                  </div>
                  {link?.external_username && (
                    <div className="font-mono text-[11px] text-muted-foreground truncate">
                      @{link.external_username}
                    </div>
                  )}
                  {!status?.configured && (
                    <div className="text-[11px] text-amber-600 dark:text-amber-400">
                      {t.cabinet.messengerBotOffline}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 min-w-0">
                  {!link ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant={draft ? 'outline' : 'default'}
                        disabled={isBusy}
                        onClick={() => handleGenerateBotLink(item.id)}
                        className="w-full whitespace-nowrap"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        {t.cabinet.messengerConnectBtn}
                      </Button>

                      {draft && (
                        <div className="rounded-xl border border-brand/40 bg-brand/10 p-3 space-y-2 text-xs min-w-0">
                          <div className="text-foreground font-medium leading-snug">
                            {t.cabinet.messengerTokenHint}
                          </div>
                          <code className="block w-full rounded-lg border border-border bg-background px-2.5 py-2 text-center font-mono text-xs sm:text-sm font-bold text-foreground select-all break-all">
                            {draft.command}
                          </code>
                          <div className="flex flex-wrap items-center gap-2">
                            {draft.deepLinkUrl && (
                              <a
                                href={draft.deepLinkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 min-w-[135px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 whitespace-nowrap"
                              >
                                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                {t.cabinet.messengerOpenBotBtn}
                              </a>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                navigator.clipboard?.writeText(draft.command);
                                setFeedback(t.cabinet.messengerCmdCopied);
                              }}
                              className="flex-1 min-w-[100px] whitespace-nowrap"
                            >
                              <Copy className="h-3.5 w-3.5 shrink-0" />
                              {t.cabinet.messengerCopyCmdBtn}
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => handleToggleBot(item.id, !link.enabled)}
                        className="whitespace-nowrap"
                      >
                        {link.enabled ? t.cabinet.messengerPauseBtn : t.cabinet.messengerResumeBtn}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy || !link.enabled || !status?.configured}
                        onClick={() => handleTestBot(item.id)}
                        className="whitespace-nowrap"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {t.cabinet.messengerTestBtn}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => handleDisconnectBot(item.id)}
                        className="text-red-600 dark:text-red-400 whitespace-nowrap"
                      >
                        {t.cabinet.messengerDisconnectBtn}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <BellRing className="h-4 w-4 text-brand shrink-0" />
              <span className="text-sm font-bold text-foreground">
                {t.cabinet.webPushTitle}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  pushSubscribedHere
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : pushPermission === 'denied'
                      ? 'bg-red-500/15 text-red-700 dark:text-red-400'
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                {!pushSupported
                  ? t.cabinet.webPushStatusUnsupported
                  : pushSubscribedHere
                    ? t.cabinet.webPushStatusOn
                    : pushPermission === 'denied'
                      ? t.cabinet.webPushStatusBlocked
                      : t.cabinet.webPushStatusOff}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
              {t.cabinet.webPushDesc}
            </p>
            {pushIsIOSNeedsInstall && (
              <p className="text-[11px] text-brand font-medium flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5 shrink-0" />
                {t.cabinet.webPushIosHint}
              </p>
            )}
            <div className="text-[11px] font-mono text-muted-foreground">
              {t.cabinet.webPushDevicesCount} {pushAccountDevicesCount}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pushSubscribedHere ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pushBusy}
                  onClick={handleSendMyTestPush}
                  className="whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" />
                  {t.cabinet.webPushTestBtn}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pushBusy}
                  onClick={handleDisableWebPush}
                  className="whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.cabinet.webPushDisableBtn}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={pushBusy || !pushSupported || pushPermission === 'denied'}
                onClick={handleEnableWebPush}
                className="whitespace-nowrap"
              >
                <BellRing className="h-3.5 w-3.5" />
                {t.cabinet.webPushEnableBtn}
              </Button>
            )}
          </div>
        </div>

        <div className="text-[11px] text-muted-foreground">
          {t.cabinet.messengerBotCommandsHint}
        </div>
      </Card>

      {isOwner && ownerIntStatus && (
        <Card variant="framed" className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-brand shrink-0" />
                <h2 className="font-display text-base font-bold text-foreground">
                  {t.cabinet.ownerIntTitle}
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground max-w-3xl">
                {t.cabinet.ownerIntDesc}
              </p>
            </div>
            <TabsList className="w-full lg:w-auto shrink-0">
              <TabsTrigger
                active={ownerIntTab === 'bots'}
                onClick={() => setOwnerIntTab('bots')}
                className="flex-1 lg:flex-initial whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {t.cabinet.ownerIntTabBots}
              </TabsTrigger>
              <TabsTrigger
                active={ownerIntTab === 'email'}
                onClick={() => setOwnerIntTab('email')}
                className="flex-1 lg:flex-initial whitespace-nowrap"
              >
                <Server className="h-3.5 w-3.5" />
                {t.cabinet.ownerIntTabEmail}
              </TabsTrigger>
              <TabsTrigger
                active={ownerIntTab === 'push'}
                onClick={() => {
                  setOwnerIntTab('push');
                  void loadOwnerPushLogs();
                }}
                className="flex-1 lg:flex-initial whitespace-nowrap"
              >
                <BellRing className="h-3.5 w-3.5" />
                {t.cabinet.ownerIntTabPush}
              </TabsTrigger>
            </TabsList>
          </div>

          {ownerIntTab === 'bots' ? (
            <form onSubmit={handleSaveOwnerBots} className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {t.cabinet.messengerTelegram}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        ownerIntStatus.messengers.telegram.configured
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {ownerIntStatus.messengers.telegram.configured
                        ? t.cabinet.ownerIntConfigured
                        : t.cabinet.ownerIntNotConfigured}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntTgUsername}
                    </label>
                    <Input
                      type="text"
                      value={tgUsername}
                      onChange={(e) => setTgUsername(e.target.value)}
                      placeholder="PlaceFest_bot"
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntTgToken}
                      </label>
                      {ownerIntStatus.messengers.telegram.configured && (
                        <button
                          type="button"
                          disabled={ownerIntSaving}
                          onClick={() =>
                            handleClearOwnerBotSecret({telegram: {clearToken: true}})
                          }
                          className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {t.cabinet.ownerIntClearSecretBtn}
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      autoComplete="off"
                      value={tgToken}
                      onChange={(e) => setTgToken(e.target.value)}
                      placeholder={
                        ownerIntStatus.messengers.telegram.configured
                          ? t.cabinet.ownerIntSecretSavedHint
                          : t.cabinet.ownerIntEnterTokenPlaceholder
                      }
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntWebhookSecret}
                      </label>
                      {ownerIntStatus.messengers.telegram.hasWebhookSecret && (
                        <button
                          type="button"
                          disabled={ownerIntSaving}
                          onClick={() =>
                            handleClearOwnerBotSecret({telegram: {clearWebhookSecret: true}})
                          }
                          className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {t.cabinet.ownerIntClearSecretBtn}
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      autoComplete="off"
                      value={tgWebhookSecret}
                      onChange={(e) => setTgWebhookSecret(e.target.value)}
                      placeholder={
                        ownerIntStatus.messengers.telegram.hasWebhookSecret
                          ? t.cabinet.ownerIntSecretSavedHint
                          : t.cabinet.ownerIntEnterTokenPlaceholder
                      }
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1 pt-2 border-t border-border/60">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntTgApiBaseUrl}
                    </label>
                    <Input
                      type="url"
                      autoComplete="off"
                      value={tgApiBaseUrl}
                      onChange={(e) => setTgApiBaseUrl(e.target.value)}
                      placeholder="https://tg-relay.example.com"
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntTgRelaySecret}
                      </label>
                      {ownerIntStatus.messengers.telegram.hasRelaySecret && (
                        <button
                          type="button"
                          disabled={ownerIntSaving}
                          onClick={() =>
                            handleClearOwnerBotSecret({telegram: {clearRelaySecret: true}})
                          }
                          className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {t.cabinet.ownerIntClearSecretBtn}
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      autoComplete="off"
                      value={tgRelaySecret}
                      onChange={(e) => setTgRelaySecret(e.target.value)}
                      placeholder={
                        ownerIntStatus.messengers.telegram.hasRelaySecret
                          ? t.cabinet.ownerIntSecretSavedHint
                          : t.cabinet.ownerIntEnterTokenPlaceholder
                      }
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntTgWebhookPublicUrl}
                    </label>
                    <Input
                      type="url"
                      autoComplete="off"
                      value={tgWebhookPublicUrl}
                      onChange={(e) => setTgWebhookPublicUrl(e.target.value)}
                      placeholder="https://tg-relay.example.com/webhook/telegram"
                      className="text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {t.cabinet.messengerMax}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        ownerIntStatus.messengers.max.configured
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {ownerIntStatus.messengers.max.configured
                        ? t.cabinet.ownerIntConfigured
                        : t.cabinet.ownerIntNotConfigured}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntMaxUsername}
                    </label>
                    <Input
                      type="text"
                      value={maxUsername}
                      onChange={(e) => setMaxUsername(e.target.value)}
                      placeholder="placefest_bot"
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntMaxToken}
                      </label>
                      {ownerIntStatus.messengers.max.configured && (
                        <button
                          type="button"
                          disabled={ownerIntSaving}
                          onClick={() => handleClearOwnerBotSecret({max: {clearToken: true}})}
                          className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {t.cabinet.ownerIntClearSecretBtn}
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      autoComplete="off"
                      value={maxToken}
                      onChange={(e) => setMaxToken(e.target.value)}
                      placeholder={
                        ownerIntStatus.messengers.max.configured
                          ? t.cabinet.ownerIntSecretSavedHint
                          : t.cabinet.ownerIntEnterTokenPlaceholder
                      }
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntWebhookSecret}
                      </label>
                      {ownerIntStatus.messengers.max.hasWebhookSecret && (
                        <button
                          type="button"
                          disabled={ownerIntSaving}
                          onClick={() =>
                            handleClearOwnerBotSecret({max: {clearWebhookSecret: true}})
                          }
                          className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {t.cabinet.ownerIntClearSecretBtn}
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      autoComplete="off"
                      value={maxWebhookSecret}
                      onChange={(e) => setMaxWebhookSecret(e.target.value)}
                      placeholder={
                        ownerIntStatus.messengers.max.hasWebhookSecret
                          ? t.cabinet.ownerIntSecretSavedHint
                          : t.cabinet.ownerIntEnterTokenPlaceholder
                      }
                      className="text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {t.cabinet.messengerVk}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        ownerIntStatus.messengers.vk.configured
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {ownerIntStatus.messengers.vk.configured
                        ? t.cabinet.ownerIntConfigured
                        : t.cabinet.ownerIntNotConfigured}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntVkScreenName}
                      </label>
                      <Input
                        type="text"
                        value={vkScreenName}
                        onChange={(e) => setVkScreenName(e.target.value)}
                        placeholder="placefest"
                        className="text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntVkGroupId}
                      </label>
                      <Input
                        type="text"
                        value={vkGroupId}
                        onChange={(e) => setVkGroupId(e.target.value)}
                        placeholder="123456789"
                        className="text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntVkToken}
                      </label>
                      {ownerIntStatus.messengers.vk.configured && (
                        <button
                          type="button"
                          disabled={ownerIntSaving}
                          onClick={() => handleClearOwnerBotSecret({vk: {clearToken: true}})}
                          className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {t.cabinet.ownerIntClearSecretBtn}
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      autoComplete="off"
                      value={vkToken}
                      onChange={(e) => setVkToken(e.target.value)}
                      placeholder={
                        ownerIntStatus.messengers.vk.configured
                          ? t.cabinet.ownerIntSecretSavedHint
                          : t.cabinet.ownerIntEnterTokenPlaceholder
                      }
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label className="block text-[11px] font-medium text-muted-foreground truncate">
                          {t.cabinet.ownerIntVkConfirm}
                        </label>
                        {ownerIntStatus.messengers.vk.hasConfirmationCode && (
                          <button
                            type="button"
                            disabled={ownerIntSaving}
                            onClick={() =>
                              handleClearOwnerBotSecret({vk: {clearConfirmationCode: true}})
                            }
                            className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer shrink-0"
                          >
                            {t.cabinet.ownerIntClearSecretBtn}
                          </button>
                        )}
                      </div>
                      <Input
                        type="password"
                        autoComplete="off"
                        value={vkConfirmCode}
                        onChange={(e) => setVkConfirmCode(e.target.value)}
                        placeholder={
                          ownerIntStatus.messengers.vk.hasConfirmationCode
                            ? t.cabinet.ownerIntSecretSavedHint
                            : t.cabinet.ownerIntEnterTokenPlaceholder
                        }
                        className="text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label className="block text-[11px] font-medium text-muted-foreground truncate">
                          {t.cabinet.ownerIntVkSecret}
                        </label>
                        {ownerIntStatus.messengers.vk.hasCallbackSecret && (
                          <button
                            type="button"
                            disabled={ownerIntSaving}
                            onClick={() =>
                              handleClearOwnerBotSecret({vk: {clearCallbackSecret: true}})
                            }
                            className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer shrink-0"
                          >
                            {t.cabinet.ownerIntClearSecretBtn}
                          </button>
                        )}
                      </div>
                      <Input
                        type="password"
                        autoComplete="off"
                        value={vkCallbackSecret}
                        onChange={(e) => setVkCallbackSecret(e.target.value)}
                        placeholder={
                          ownerIntStatus.messengers.vk.hasCallbackSecret
                            ? t.cabinet.ownerIntSecretSavedHint
                            : t.cabinet.ownerIntEnterTokenPlaceholder
                        }
                        className="text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={ownerIntSaving} className="whitespace-nowrap">
                  <CheckCircle2 className="h-4 w-4" />
                  {ownerIntSaving ? t.cabinet.ownerIntSavingBtn : t.cabinet.ownerIntSaveBotsBtn}
                </Button>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Globe className="h-3.5 w-3.5 text-brand shrink-0" />
                  {t.cabinet.ownerIntWebhookSyncTitle}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {t.cabinet.ownerIntWebhookSyncHint}
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    type="url"
                    value={webhookBaseUrl}
                    onChange={(e) => setWebhookBaseUrl(e.target.value)}
                    placeholder="https://portal.example.ru"
                    className="text-xs font-mono flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={ownerSyncingWebhooks}
                    onClick={handleSyncWebhooks}
                    className="shrink-0 whitespace-nowrap"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {t.cabinet.ownerIntSyncWebhooksBtn}
                  </Button>
                </div>
                {webhookSyncResult && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {Object.entries(webhookSyncResult).map(([prov, res]) => (
                      <div
                        key={prov}
                        className="rounded-lg border border-border bg-background/60 px-3 py-2 text-[11px]"
                      >
                        <div className="font-mono font-bold uppercase text-foreground">
                          {prov}: {res.ok ? 'OK' : '—'}
                        </div>
                        <div className="text-muted-foreground break-words mt-0.5">{res.detail}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </form>
          ) : ownerIntTab === 'email' ? (
            <form onSubmit={handleSaveOwnerEmail} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-muted-foreground">
                      {t.cabinet.ownerIntEmailProviderLabel}
                    </label>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        ownerIntStatus.email.configured
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {ownerIntStatus.email.configured
                        ? ownerIntStatus.email.activeProvider.toUpperCase()
                        : t.cabinet.ownerIntNotConfigured}
                    </span>
                  </div>
                  <Select
                    value={emailPreferredProvider}
                    onChange={(e) => setEmailPreferredProvider(e.target.value)}
                    className="text-xs"
                  >
                    <option value="auto">{t.cabinet.ownerIntEmailProviderAuto}</option>
                    <option value="brevo">{t.cabinet.ownerIntEmailProviderBrevo}</option>
                    <option value="resend">{t.cabinet.ownerIntEmailProviderResend}</option>
                    <option value="smtp">{t.cabinet.ownerIntEmailProviderSmtp}</option>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-muted-foreground">
                    {t.cabinet.ownerIntSmtpFrom}
                  </label>
                  <Input
                    type="text"
                    value={smtpFrom}
                    onChange={(e) => setSmtpFrom(e.target.value)}
                    placeholder="PlaceFest <noreply@placefest.ru>"
                    className="text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-muted-foreground">
                      {t.cabinet.ownerIntBrevoKey}
                    </label>
                    {ownerIntStatus.email.hasBrevoKey && (
                      <button
                        type="button"
                        disabled={ownerIntSaving}
                        onClick={() => handleClearOwnerEmailSecret('clearBrevoKey')}
                        className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        {t.cabinet.ownerIntClearSecretBtn}
                      </button>
                    )}
                  </div>
                  <Input
                    type="password"
                    autoComplete="off"
                    value={brevoKey}
                    onChange={(e) => setBrevoKey(e.target.value)}
                    placeholder={
                      ownerIntStatus.email.hasBrevoKey
                        ? t.cabinet.ownerIntSecretSavedHint
                        : t.cabinet.ownerIntEnterTokenPlaceholder
                    }
                    className="text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-muted-foreground">
                      {t.cabinet.ownerIntResendKey}
                    </label>
                    {ownerIntStatus.email.hasResendKey && (
                      <button
                        type="button"
                        disabled={ownerIntSaving}
                        onClick={() => handleClearOwnerEmailSecret('clearResendKey')}
                        className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        {t.cabinet.ownerIntClearSecretBtn}
                      </button>
                    )}
                  </div>
                  <Input
                    type="password"
                    autoComplete="off"
                    value={resendKey}
                    onChange={(e) => setResendKey(e.target.value)}
                    placeholder={
                      ownerIntStatus.email.hasResendKey
                        ? t.cabinet.ownerIntSecretSavedHint
                        : t.cabinet.ownerIntEnterTokenPlaceholder
                    }
                    className="text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-muted-foreground">
                    {t.cabinet.ownerIntSmtpReplyTo}
                  </label>
                  <Input
                    type="email"
                    value={smtpReplyTo}
                    onChange={(e) => setSmtpReplyTo(e.target.value)}
                    placeholder="support@placefest.ru"
                    className="text-xs font-mono"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/25 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntSmtpHost}
                    </label>
                    <Input
                      type="text"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      placeholder="smtp.yandex.ru"
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntSmtpPort}
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={65535}
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(e.target.value)}
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={smtpSecure}
                        onChange={(e) => setSmtpSecure(e.target.checked)}
                        className="h-4 w-4 accent-primary rounded"
                      />
                      <span>{t.cabinet.ownerIntSmtpSecure}</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntSmtpUser}
                    </label>
                    <Input
                      type="text"
                      value={smtpUser}
                      onChange={(e) => setSmtpUser(e.target.value)}
                      placeholder="noreply@yourdomain.ru"
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntSmtpPass}
                      </label>
                      {ownerIntStatus.email.hasSmtpPass && (
                        <button
                          type="button"
                          disabled={ownerIntSaving}
                          onClick={() => handleClearOwnerEmailSecret('clearSmtpPass')}
                          className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {t.cabinet.ownerIntClearSecretBtn}
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      autoComplete="off"
                      value={smtpPass}
                      onChange={(e) => setSmtpPass(e.target.value)}
                      placeholder={
                        ownerIntStatus.email.hasSmtpPass
                          ? t.cabinet.ownerIntSecretSavedHint
                          : t.cabinet.ownerIntEnterTokenPlaceholder
                      }
                      className="text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/25 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-foreground">
                    {t.cabinet.ownerIntImapSectionTitle}
                  </div>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      ownerIntStatus.email.imapConfigured
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {ownerIntStatus.email.imapConfigured
                      ? t.cabinet.ownerIntImapActive
                      : t.cabinet.ownerIntImapInactive}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {t.cabinet.ownerIntImapSectionHint}
                </p>

                <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={imapSaveSent}
                    onChange={(e) => setImapSaveSent(e.target.checked)}
                    className="h-4 w-4 accent-primary rounded"
                  />
                  <span>{t.cabinet.ownerIntImapSaveSent}</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntImapHost}
                    </label>
                    <Input
                      type="text"
                      value={imapHost}
                      onChange={(e) => setImapHost(e.target.value)}
                      placeholder={ownerIntStatus.email.imapEffectiveHost || 'imap.yandex.ru'}
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntImapPort}
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={65535}
                      value={imapPort}
                      onChange={(e) => setImapPort(e.target.value)}
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={imapSecure}
                        onChange={(e) => setImapSecure(e.target.checked)}
                        className="h-4 w-4 accent-primary rounded"
                      />
                      <span>{t.cabinet.ownerIntImapSecure}</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntImapUser}
                    </label>
                    <Input
                      type="text"
                      value={imapUser}
                      onChange={(e) => setImapUser(e.target.value)}
                      placeholder={ownerIntStatus.email.smtpUser || 'noreply@yourdomain.ru'}
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-medium text-muted-foreground">
                        {t.cabinet.ownerIntImapPass}
                      </label>
                      {ownerIntStatus.email.hasImapPass && (
                        <button
                          type="button"
                          disabled={ownerIntSaving}
                          onClick={() => handleClearOwnerEmailSecret('clearImapPass')}
                          className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {t.cabinet.ownerIntClearSecretBtn}
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      autoComplete="off"
                      value={imapPass}
                      onChange={(e) => setImapPass(e.target.value)}
                      placeholder={
                        ownerIntStatus.email.hasImapPass
                          ? t.cabinet.ownerIntSecretSavedHint
                          : t.cabinet.ownerIntEnterTokenPlaceholder
                      }
                      className="text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntImapFolder}
                    </label>
                    <Input
                      type="text"
                      value={imapSentFolder}
                      onChange={(e) => setImapSentFolder(e.target.value)}
                      placeholder="Sent"
                      className="text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1 pt-1 border-t border-border/60">
                  <label className="block text-[11px] font-medium text-muted-foreground">
                    {t.cabinet.ownerIntArchiveBcc}
                  </label>
                  <Input
                    type="text"
                    value={smtpArchiveBcc}
                    onChange={(e) => setSmtpArchiveBcc(e.target.value)}
                    placeholder="archive@yourdomain.ru"
                    className="text-xs font-mono"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {t.cabinet.ownerIntArchiveBccHint}
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={ownerIntSaving} className="whitespace-nowrap">
                  <CheckCircle2 className="h-4 w-4" />
                  {ownerIntSaving ? t.cabinet.ownerIntSavingBtn : t.cabinet.ownerIntSaveEmailBtn}
                </Button>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Mail className="h-3.5 w-3.5 text-brand shrink-0" />
                  {t.cabinet.ownerIntTestEmailTitle}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    type="email"
                    value={testEmailTo}
                    onChange={(e) => setTestEmailTo(e.target.value)}
                    placeholder={user.email}
                    className="text-xs font-mono flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={ownerTestingEmail || !ownerIntStatus.email.configured}
                    onClick={handleSendOwnerTestEmail}
                    className="shrink-0 whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {t.cabinet.ownerIntTestEmailBtn}
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/15 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-foreground">
                      {t.cabinet.ownerIntLogsTitle}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {t.cabinet.ownerIntLogsDesc}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={emailLogsLoading}
                    onClick={() => void loadOwnerEmailLogs()}
                    className="shrink-0 whitespace-nowrap"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${emailLogsLoading ? 'animate-spin' : ''}`} />
                    {t.cabinet.ownerIntLogsRefresh}
                  </Button>
                </div>

                {emailLogs.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t.cabinet.ownerIntLogsEmpty}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="px-0 pr-3 text-[11px]">{t.cabinet.ownerIntLogColDate}</TableHead>
                          <TableHead className="px-0 pr-3 text-[11px]">{t.cabinet.ownerIntLogColTo}</TableHead>
                          <TableHead className="px-0 pr-3 text-[11px]">{t.cabinet.ownerIntLogColSubject}</TableHead>
                          <TableHead className="px-0 pr-3 text-[11px]">{t.cabinet.ownerIntLogColStatus}</TableHead>
                          <TableHead className="px-0 text-[11px] text-right">{t.cabinet.ownerIntLogColImap}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {emailLogs.map((log) => {
                          const statusBadgeClass =
                            log.delivery_status === 'sent'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : log.delivery_status === 'failed'
                                ? 'bg-red-500/15 text-red-700 dark:text-red-400'
                                : 'bg-muted text-muted-foreground';
                          const statusLabel =
                            log.delivery_status === 'sent'
                              ? t.cabinet.ownerIntLogStatusSent
                              : log.delivery_status === 'failed'
                                ? t.cabinet.ownerIntLogStatusFailed
                                : log.delivery_status === 'not_configured'
                                  ? t.cabinet.ownerIntLogStatusSkipped
                                  : t.cabinet.ownerIntLogStatusQueued;
                          return (
                            <TableRow key={log.id}>
                              <TableCell className="px-0 pr-3 text-[11px] font-mono text-muted-foreground whitespace-nowrap">
                                {(log.sent_at || '').slice(0, 16).replace('T', ' ')}
                              </TableCell>
                              <TableCell className="px-0 pr-3 text-xs font-mono text-foreground whitespace-nowrap">
                                {log.recipient_email}
                              </TableCell>
                              <TableCell className="px-0 pr-3 text-xs text-foreground min-w-[160px]">
                                <div>{log.subject}</div>
                                {log.delivery_error && (
                                  <div className="text-[11px] text-red-600 dark:text-red-400 break-words mt-0.5">
                                    {log.delivery_error}
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="px-0 pr-3 text-[11px] whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold ${statusBadgeClass}`}
                                >
                                  {statusLabel}
                                  {log.delivery_provider && log.delivery_provider !== 'none'
                                    ? ` · ${log.delivery_provider.toUpperCase()}`
                                    : ''}
                                </span>
                              </TableCell>
                              <TableCell className="px-0 text-[11px] text-right whitespace-nowrap text-muted-foreground">
                                {log.imap_saved ? (
                                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                    {t.cabinet.ownerIntLogImapSaved}
                                  </span>
                                ) : (
                                  '—'
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                      <BellRing className="h-4 w-4 text-brand shrink-0" />
                      {t.cabinet.ownerIntPushTitle}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1 max-w-3xl">
                      {t.cabinet.ownerIntPushDesc}
                    </p>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                    {ownerIntStatus.webPush?.source === 'env'
                      ? t.cabinet.ownerIntPushSourceEnv
                      : t.cabinet.ownerIntPushSourceDb}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-border bg-background/60 p-3">
                    <div className="text-[11px] text-muted-foreground">{t.cabinet.ownerIntPushStatActive}</div>
                    <div className="font-mono text-lg font-bold text-foreground tabular-nums mt-0.5">
                      {ownerIntStatus.webPush?.activeSubscriptions ?? 0}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-background/60 p-3">
                    <div className="text-[11px] text-muted-foreground">{t.cabinet.ownerIntPushStatUsers}</div>
                    <div className="font-mono text-lg font-bold text-brand tabular-nums mt-0.5">
                      {ownerIntStatus.webPush?.usersWithPush ?? 0}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-background/60 p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted-foreground">VAPID</div>
                      <div className="font-mono text-[11px] text-foreground truncate mt-0.5">
                        {ownerIntStatus.webPush?.publicKeyPreview || '—'}
                      </div>
                    </div>
                    {ownerIntStatus.webPush?.source !== 'env' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={ownerRegeningPushKeys}
                        onClick={handleRegenerateVapidKeys}
                        className="shrink-0 whitespace-nowrap"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${ownerRegeningPushKeys ? 'animate-spin' : ''}`} />
                        {t.cabinet.ownerIntPushRegenBtn}
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntPushTestTargetLabel}
                    </label>
                    <Select
                      value={ownerPushTarget}
                      onChange={(e) => setOwnerPushTarget(e.target.value as 'me' | 'user' | 'all')}
                      className="text-xs"
                    >
                      <option value="me">{t.cabinet.ownerIntPushTargetMe}</option>
                      <option value="user">{t.cabinet.ownerIntPushTargetUser}</option>
                      <option value="all">{t.cabinet.ownerIntPushTargetAll}</option>
                    </Select>
                  </div>
                  {ownerPushTarget === 'user' && (
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-muted-foreground">
                        Email
                      </label>
                      <Input
                        type="email"
                        value={ownerPushTargetEmail}
                        onChange={(e) => setOwnerPushTargetEmail(e.target.value)}
                        placeholder={t.cabinet.ownerIntPushTestEmailPlaceholder}
                        className="text-xs font-mono"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntPushTestTitleLabel}
                    </label>
                    <Input
                      type="text"
                      value={ownerPushTitle}
                      onChange={(e) => setOwnerPushTitle(e.target.value)}
                      placeholder={t.cabinet.ownerIntPushTestTitleDefault}
                      maxLength={100}
                      className="text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      {t.cabinet.ownerIntPushTestBodyLabel}
                    </label>
                    <Input
                      type="text"
                      value={ownerPushBody}
                      onChange={(e) => setOwnerPushBody(e.target.value)}
                      placeholder={t.cabinet.ownerIntPushTestBodyDefault}
                      maxLength={300}
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    {pushSubscribedHere ? t.cabinet.webPushStatusOn : t.cabinet.webPushStatusOff}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {!pushSubscribedHere && pushSupported && pushPermission !== 'denied' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pushBusy}
                        onClick={handleEnableWebPush}
                        className="whitespace-nowrap"
                      >
                        <BellRing className="h-3.5 w-3.5" />
                        {t.cabinet.webPushEnableBtn}
                      </Button>
                    )}
                    <Button
                      type="button"
                      disabled={ownerTestingPush}
                      onClick={handleSendOwnerTestPush}
                      className="whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {t.cabinet.ownerIntPushTestBtn}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/15 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-foreground">
                    {t.cabinet.ownerIntPushLogsTitle}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pushLogsLoading}
                    onClick={() => void loadOwnerPushLogs()}
                    className="shrink-0 whitespace-nowrap"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${pushLogsLoading ? 'animate-spin' : ''}`} />
                    {t.cabinet.ownerIntLogsRefresh}
                  </Button>
                </div>

                {pushLogs.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t.cabinet.ownerIntPushLogsEmpty}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="px-0 pr-3 text-[11px]">{t.cabinet.ownerIntLogColDate}</TableHead>
                          <TableHead className="px-0 pr-3 text-[11px]">{t.cabinet.ownerIntLogColTo}</TableHead>
                          <TableHead className="px-0 pr-3 text-[11px]">{t.cabinet.ownerIntLogColSubject}</TableHead>
                          <TableHead className="px-0 text-[11px] text-right">{t.cabinet.ownerIntLogColStatus}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pushLogs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="px-0 pr-3 text-[11px] font-mono text-muted-foreground whitespace-nowrap">
                              {(log.sent_at || '').slice(0, 16).replace('T', ' ')}
                            </TableCell>
                            <TableCell className="px-0 pr-3 text-xs font-mono text-foreground whitespace-nowrap">
                              {log.recipient_email}
                            </TableCell>
                            <TableCell className="px-0 pr-3 text-xs text-foreground min-w-[160px]">
                              <div>{log.subject}</div>
                              {log.delivery_error && (
                                <div className="text-[11px] text-red-600 dark:text-red-400 break-words mt-0.5">
                                  {log.delivery_error}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="px-0 text-[11px] text-right whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold ${
                                  log.delivery_status === 'sent'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                    : 'bg-red-500/15 text-red-700 dark:text-red-400'
                                }`}
                              >
                                {log.delivery_status === 'sent'
                                  ? t.cabinet.ownerIntLogStatusSent
                                  : t.cabinet.ownerIntLogStatusFailed}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          )}
        </Card>
      )}

      <Card variant="framed" className="p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-brand" />
          <h2 className="font-display text-base font-bold text-foreground">
            {t.cabinet.rolesTitle}
          </h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{t.cabinet.rolesDesc}</p>

        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-0 pr-4">{t.cabinet.colScope}</TableHead>
                <TableHead className="px-0 pr-4">{t.cabinet.colRole}</TableHead>
                <TableHead className="px-0 pr-4">{t.cabinet.colEvent}</TableHead>
                <TableHead className="px-0 text-right">{t.cabinet.colAction}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles?.globalRoles.map((gr, idx) => (
                <TableRow key={`g-${idx}`}>
                  <TableCell className="px-0 pr-4 text-xs font-mono text-muted-foreground">
                    {t.cabinet.scopePortal}
                  </TableCell>
                  <TableCell className="px-0 pr-4 font-semibold text-foreground">
                    {getRoleLabel(gr.role_code, gr.name_ru)}
                  </TableCell>
                  <TableCell className="px-0 pr-4 text-muted-foreground">
                    {t.cabinet.allEvents}
                  </TableCell>
                  <TableCell className="px-0 text-right text-xs">
                    {gr.role_code === 'owner' && onOpenAdmin ? (
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="font-semibold text-brand hover:underline cursor-pointer"
                      >
                        {t.cabinet.openAdmin}
                      </button>
                    ) : gr.role_code === 'organizer' || gr.role_code === 'event_admin' ? (
                      <button
                        type="button"
                        onClick={() => onOpenOrganizer(0)}
                        className="font-semibold text-brand hover:underline cursor-pointer"
                      >
                        {t.cabinet.openOrganizer}
                      </button>
                    ) : gr.role_code === 'judge' ? (
                      <button
                        type="button"
                        onClick={() => onOpenJudging(0)}
                        className="font-semibold text-brand hover:underline cursor-pointer"
                      >
                        {t.cabinet.openJudging}
                      </button>
                    ) : (
                      <span className="text-muted-foreground">{t.cabinet.global}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {roles?.eventRoles.map((er, idx) => (
                <TableRow key={`e-${idx}`}>
                  <TableCell className="px-0 pr-4 text-xs font-mono text-muted-foreground">
                    {t.cabinet.scopeStaff}
                  </TableCell>
                  <TableCell className="px-0 pr-4 font-semibold text-brand">
                    {getRoleLabel(er.role_code, er.name_ru)}
                  </TableCell>
                  <TableCell className="px-0 pr-4 text-foreground">
                    {er.event_title}
                  </TableCell>
                  <TableCell className="px-0 text-right">
                    {er.role_code === 'event_admin' || er.role_code === 'organizer' ? (
                      <button
                        type="button"
                        onClick={() => onOpenOrganizer(er.event_id)}
                        className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                      >
                        {t.cabinet.openOrganizer}
                      </button>
                    ) : er.role_code === 'judge' ? (
                      <button
                        type="button"
                        onClick={() => onOpenJudging(er.event_id)}
                        className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                      >
                        {t.cabinet.openJudging}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectEvent(er.event_id)}
                        className="text-xs font-semibold text-muted-foreground hover:underline cursor-pointer"
                      >
                        {t.cabinet.viewEvent}
                      </button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {roles?.participationRoles.map((pr, idx) => (
                <TableRow key={`p-${idx}`}>
                  <TableCell className="px-0 pr-4 text-xs font-mono text-muted-foreground">
                    {t.cabinet.scopePart}
                  </TableCell>
                  <TableCell className="px-0 pr-4 font-semibold text-emerald-700 dark:text-emerald-400">
                    {getRoleLabel(pr.role_code, pr.name_ru)}
                  </TableCell>
                  <TableCell className="px-0 pr-4 text-foreground">
                    {pr.event_title}
                    {pr.team_name ? ` · ${t.cabinet.teamQuote} «${pr.team_name}»` : ''}
                  </TableCell>
                  <TableCell className="px-0 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectEvent(pr.event_id)}
                      className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                    >
                      {t.cabinet.eventCard}
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-base font-bold text-foreground">
          {t.cabinet.myAppsTitle} ({applications.length})
        </h2>
        {applications.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{t.cabinet.noApps}</p>
        ) : (
          <div className="mt-4 divide-y divide-border">
            {applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
              >
                <div>
                  <div className="text-xs text-muted-foreground">
                    {getFormatLabel(app.event_format || '')} ·{' '}
                    {getCityName({city_name: app.city_name, city_name_en: app.city_name_en})} ·{' '}
                    {formatDate(app.start_date)}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectEvent(app.event_id)}
                    className="mt-0.5 text-left text-sm font-bold text-foreground hover:text-brand cursor-pointer"
                  >
                    {app.event_title}
                  </button>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {t.cabinet.appNum}{app.id}
                    {app.stage_title ? ` · ${t.cabinet.stageLabel} «${app.stage_title}»` : ''}
                    {app.team_name ? ` · ${t.cabinet.teamLabel} «${app.team_name}»` : ''}
                    {app.is_captain ? ` · ${t.cabinet.captainBadge}` : ''}
                  </div>
                  {app.event_status === 'cancelled' && (
                    <div className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                      {t.cabinet.eventCancelledBadge}
                      {app.event_cancel_reason ? ` — ${app.event_cancel_reason}` : ''}
                    </div>
                  )}
                  {app.event_status !== 'cancelled' && app.stage_status === 'cancelled' && (
                    <div className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {t.cabinet.stageCancelledBadge}
                      {app.stage_cancel_reason ? ` — ${app.stage_cancel_reason}` : ''}
                    </div>
                  )}
                  {app.rejection_reason && (
                    <div className="mt-1 text-xs text-red-700 dark:text-red-400">
                      {t.cabinet.rejectionReason} {app.rejection_reason}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-xs font-bold ${
                      app.status === 'accepted'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : app.status === 'rejected'
                          ? 'text-red-700 dark:text-red-400'
                          : app.status === 'submitted'
                            ? 'text-brand'
                            : 'text-muted-foreground'
                    }`}
                  >
                    {getAppStatusLabel(app.status)}
                  </span>
                  {app.status === 'draft' && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleSubmitDraft(app.id)}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {t.cabinet.submitDraftBtn}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {Object.values(teamDetails).length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-base font-bold text-foreground flex items-center gap-2">
            <Users className="h-4 w-4 text-brand" />
            {t.cabinet.teamsSection}
          </h2>
          {Object.values(teamDetails).map((td) => {
            const isCaptain = td.team.captain_user_id === user.id;
            return (
              <Card key={td.team.id} variant="framed" className="p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <div className="font-mono text-xs text-brand">
                      {isCaptain ? t.cabinet.youAreCaptain : t.cabinet.teamMember}
                    </div>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-foreground">
                      {td.team.name}
                    </h3>
                  </div>

                  {isCaptain ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-xs text-muted-foreground">
                        {t.cabinet.inviteLimitLabel}
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={inviteLimit}
                        onChange={(e) => setInviteLimit(Number(e.target.value))}
                        className="w-16 min-h-[36px] px-2 py-1 text-xs font-mono"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleCreateInvite(td.team.event_id)}
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        {t.cabinet.createInviteBtn}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        type="text"
                        value={newTeamInput[td.team.id] || ''}
                        onChange={(e) =>
                          setNewTeamInput({...newTeamInput, [td.team.id]: e.target.value})
                        }
                        placeholder={t.cabinet.newTeamPlaceholder}
                        className="w-44 min-h-[36px] px-3 py-1 text-xs"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleLeaveOrSwitchTeam(td.team.id, newTeamInput[td.team.id])
                        }
                      >
                        {newTeamInput[td.team.id]
                          ? t.cabinet.switchTeamBtn
                          : t.cabinet.leaveTeamBtn}
                      </Button>
                    </div>
                  )}
                </div>

                <div className="divide-y divide-border">
                  {td.members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-semibold text-foreground">{m.full_name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {m.user_id === td.team.captain_user_id
                            ? t.cabinet.roleCaptain
                            : m.source === 'invite'
                              ? t.cabinet.roleByInvite
                              : t.cabinet.roleDirect}
                        </span>
                      </div>
                      {isCaptain && m.user_id !== user.id && (
                        <button
                          type="button"
                          onClick={() => handleKickMember(td.team.id, m.user_id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {t.cabinet.kickBtn}
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {isCaptain && td.invites.length > 0 && (
                  <div className="border-t border-border pt-4 space-y-2">
                    <div className="text-xs font-semibold text-foreground/85">
                      {t.cabinet.inviteLinksTitle}
                    </div>
                    {td.invites.map((inv) => {
                      const url = `${window.location.origin}/?invite=${inv.token}`;
                      return (
                        <div
                          key={inv.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 break-all font-mono text-foreground">
                            {inv.token} · {t.cabinet.usedCount} {inv.used_count}/{inv.usage_limit} ·{' '}
                            {t.cabinet.until} {formatDate(inv.expires_at)}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(url);
                              setFeedback(`${t.cabinet.msgLinkCopied} ${url}`);
                            }}
                            className="shrink-0 inline-flex items-center gap-1 font-semibold text-brand hover:underline cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {t.cabinet.copyLink}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </section>
      )}

      <Card className="p-6">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-brand" />
          <h2 className="font-display text-base font-bold text-foreground">
            {t.cabinet.emailLogTitle}
          </h2>
        </div>
        {notifications.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{t.cabinet.noNotifications}</p>
        ) : (
          <div className="mt-4 divide-y divide-border">
            {notifications.map((n) => (
              <div key={n.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground flex items-center gap-1.5 min-w-0 break-words">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    {n.channel && (
                      <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {n.channel}
                      </span>
                    )}
                    {n.subject}
                  </span>
                  <span className="shrink-0 text-xs font-mono text-muted-foreground tabular-nums">
                    {n.sent_at.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground whitespace-pre-line break-words">
                  {n.body}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
