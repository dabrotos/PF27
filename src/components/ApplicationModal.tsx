import {AlertTriangle, CheckCircle2, Info} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {ApiError, apiRequest} from '../lib/api';
import type {
  AuthUser,
  DictionaryPhoneCode,
  DictionaryPlateFormat,
  EventItem,
  FormFieldItem,
} from '../types';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Dialog, DialogContent, DialogHeader, DialogTitle} from './ui/dialog';
import {Input, Select} from './ui/input';

interface ApplicationModalProps {
  open: boolean;
  onClose: () => void;
  event: EventItem;
  fields: FormFieldItem[];
  user: AuthUser | null;
  inviteContext?: {
    token: string;
    teamName: string;
    captainName: string;
  } | null;
  onSuccess: (authUpdate?: {token: string; user: AuthUser}) => void;
  onOpenLogin: () => void;
}

export const ApplicationModal: React.FC<ApplicationModalProps> = ({
  open,
  onClose,
  event,
  fields,
  user,
  inviteContext,
  onSuccess,
  onOpenLogin,
}) => {
  const [values, setValues] = useState<Record<string, string>>({});
  const [teamName, setTeamName] = useState(inviteContext?.teamName || '');
  const [isCaptain, setIsCaptain] = useState(false);
  const [pdnConsent, setPdnConsent] = useState(true);

  const [guestEmail, setGuestEmail] = useState('');
  const [guestFullName, setGuestFullName] = useState('');
  const [guestPassword, setGuestPassword] = useState('');

  const [phoneCodes, setPhoneCodes] = useState<DictionaryPhoneCode[]>([]);
  const [plateFormats, setPlateFormats] = useState<DictionaryPlateFormat[]>([]);
  const [teamLookup, setTeamLookup] = useState<{
    found: boolean;
    team?: {captain_name: string; members_count: number; team_limit: number};
  }>({found: false});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!open) return;
    if (inviteContext?.teamName) {
      setTeamName(inviteContext.teamName);
      setIsCaptain(false);
    }
    setError(null);
    setFieldErrors({});
    Promise.all([
      apiRequest<{items: DictionaryPhoneCode[]}>('/dictionaries/phone-codes'),
      apiRequest<{items: DictionaryPlateFormat[]}>('/dictionaries/plate-formats'),
    ])
      .then(([pc, pf]) => {
        setPhoneCodes(pc.items);
        setPlateFormats(pf.items);
      })
      .catch(() => {});
  }, [open, inviteContext]);

  useEffect(() => {
    const clean = teamName.trim();
    if (!clean || !open) {
      setTeamLookup({found: false});
      return;
    }
    const timer = setTimeout(() => {
      apiRequest<{
        found: boolean;
        team?: {captain_name: string; members_count: number; team_limit: number};
      }>(`/events/${event.id}/teams/lookup?name=${encodeURIComponent(clean)}`)
        .then((res) => setTeamLookup(res))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [teamName, event.id, open]);

  const valueByKey: Record<string, string> = {};
  for (const f of fields) {
    valueByKey[f.field_key] = values[String(f.id)] || '';
  }

  const handleSave = async (submitNow: boolean) => {
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await apiRequest<{
        id: number;
        status: string;
        token?: string | null;
        user?: AuthUser;
      }>(`/events/${event.id}/applications`, {
        method: 'POST',
        body: JSON.stringify({
          values,
          teamName: teamName.trim() || undefined,
          isCaptain,
          submitNow,
          pdnConsent,
          guestEmail: user ? undefined : guestEmail,
          guestFullName: user ? undefined : guestFullName,
          guestPassword: user ? undefined : guestPassword,
          inviteToken: inviteContext?.token,
        }),
      });

      if (res.token && res.user) {
        onSuccess({token: res.token, user: res.user});
      } else {
        onSuccess();
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (Array.isArray(err.details)) {
          const map: Record<number, string> = {};
          for (const d of err.details as Array<{fieldId: number; message: string}>) {
            map[d.fieldId] = d.message;
          }
          setFieldErrors(map);
        }
      } else {
        setError('Не удалось отправить заявку');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="text-xs text-muted-foreground">Подача заявки на участие</div>
          <DialogTitle>{event.title}</DialogTitle>
        </DialogHeader>

        {inviteContext && (
          <Alert variant="info" className="mt-4">
            <AlertDescription>
              Приглашение в команду <strong>«{inviteContext.teamName}»</strong> · Капитан:{' '}
              <strong>{inviteContext.captainName}</strong>
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive" className="mt-4">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="mt-6 space-y-5">
          {!user && (
            <div className="rounded-xl border border-border bg-muted/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">
                  Данные для автоматического создания личного кабинета
                </span>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="text-xs font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap"
                >
                  Уже есть аккаунт? Войти
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground/85 mb-1">
                    Имя и фамилия *
                  </label>
                  <Input
                    type="text"
                    required
                    value={guestFullName}
                    onChange={(e) => setGuestFullName(e.target.value)}
                    placeholder="Александр Смирнов"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground/85 mb-1">
                    Email *
                  </label>
                  <Input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="alex@example.ru"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground/85 mb-1">
                  Пароль для входа в ЛК (опционально)
                </label>
                <Input
                  type="password"
                  value={guestPassword}
                  onChange={(e) => setGuestPassword(e.target.value)}
                  placeholder="Если оставить пустым, пароль сформируется автоматически"
                />
              </div>
            </div>
          )}

          {fields.map((field) => {
            if (field.depends_on_key) {
              const parentVal = valueByKey[field.depends_on_key] || '';
              if (
                field.depends_on_value !== null &&
                parentVal !== field.depends_on_value
              ) {
                return null;
              }
            }

            const val = values[String(field.id)] ?? '';
            const options: string[] = field.options_json
              ? (JSON.parse(field.options_json) as string[])
              : [];
            const fErr = fieldErrors[field.id];

            return (
              <div key={field.id}>
                <label className="block text-xs font-semibold text-foreground/90 mb-1.5">
                  {field.label}
                  {field.required ? (
                    <span className="text-brand ml-1">*</span>
                  ) : null}
                </label>

                {field.type === 'phone' && (
                  <div className="space-y-1.5">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Select
                        aria-label="Код страны"
                        onChange={(e) => {
                          const code = e.target.value;
                          if (code && !val.startsWith(code)) {
                            setValues({...values, [field.id]: `${code} `});
                          }
                        }}
                        className="w-full sm:w-40 shrink-0 text-xs font-mono"
                      >
                        <option value="">Код страны</option>
                        {phoneCodes.map((pc) => (
                          <option key={pc.id} value={pc.code}>
                            {pc.country_iso} ({pc.code})
                          </option>
                        ))}
                      </Select>
                      <Input
                        type="tel"
                        value={val}
                        onChange={(e) => setValues({...values, [field.id]: e.target.value})}
                        placeholder="+7 (999) 123-45-67"
                        className="font-mono min-w-0 flex-1"
                      />
                    </div>
                  </div>
                )}

                {field.type === 'license_plate' && (
                  <div className="space-y-1">
                    <Input
                      type="text"
                      value={val}
                      onChange={(e) =>
                        setValues({...values, [field.id]: e.target.value.toUpperCase()})
                      }
                      placeholder={
                        plateFormats.map((p) => p.example).slice(0, 2).join(' или ') ||
                        'А123ВС777'
                      }
                      className="font-mono uppercase"
                    />
                    <div className="text-[11px] text-muted-foreground">
                      Допустимые форматы: {plateFormats.map((p) => `${p.country_iso}: ${p.example}`).join(' · ')}
                    </div>
                  </div>
                )}

                {field.type === 'text' && (
                  <Input
                    type="text"
                    value={val}
                    onChange={(e) => setValues({...values, [field.id]: e.target.value})}
                  />
                )}

                {field.type === 'number' && (
                  <Input
                    type="number"
                    value={val}
                    onChange={(e) => setValues({...values, [field.id]: e.target.value})}
                    className="font-mono"
                  />
                )}

                {field.type === 'date' && (
                  <Input
                    type="date"
                    value={val}
                    onChange={(e) => setValues({...values, [field.id]: e.target.value})}
                    className="font-mono"
                  />
                )}

                {field.type === 'select' && (
                  <Select
                    value={val}
                    onChange={(e) => setValues({...values, [field.id]: e.target.value})}
                  >
                    <option value="">Выберите вариант...</option>
                    {options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </Select>
                )}

                {field.type === 'radio' && (
                  <div className="flex flex-wrap gap-2.5">
                    {options.map((opt) => (
                      <label
                        key={opt}
                        className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-lg border border-border bg-card dark:bg-secondary/60 px-3 py-2 text-xs font-medium text-foreground cursor-pointer break-words"
                      >
                        <input
                          type="radio"
                          name={`field-${field.id}`}
                          checked={val === opt}
                          onChange={() => setValues({...values, [field.id]: opt})}
                          className="accent-primary shrink-0"
                        />
                        <span className="min-w-0 break-words">{opt}</span>
                      </label>
                    ))}
                  </div>
                )}

                {field.type === 'multiselect' && (
                  <div className="flex flex-wrap gap-2">
                    {options.map((opt) => {
                      const selected = val ? val.split(',').filter(Boolean) : [];
                      const isOn = selected.includes(opt);
                      return (
                        <Button
                          key={opt}
                          type="button"
                          size="sm"
                          variant={isOn ? 'default' : 'outline'}
                          className="max-w-full whitespace-normal text-left h-auto py-1.5"
                          onClick={() => {
                            const next = isOn
                              ? selected.filter((s) => s !== opt)
                              : [...selected, opt];
                            setValues({...values, [field.id]: next.join(',')});
                          }}
                        >
                          {opt}
                        </Button>
                      );
                    })}
                  </div>
                )}

                {field.type === 'checkbox' && (
                  <label className="inline-flex items-center gap-2.5 text-sm text-foreground/90 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={val === 'true'}
                      onChange={(e) =>
                        setValues({
                          ...values,
                          [field.id]: e.target.checked ? 'true' : 'false',
                        })
                      }
                      className="h-4 w-4 rounded border-border accent-primary"
                    />
                    <span>Да, подтверждаю</span>
                  </label>
                )}

                {fErr && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fErr}</p>}
              </div>
            );
          })}

          <div className="border-t border-border pt-5 space-y-3">
            <label className="block text-xs font-semibold text-foreground/90">
              Команда (необязательно; лимит до {event.team_limit} чел.)
            </label>
            <Input
              type="text"
              value={teamName}
              disabled={Boolean(inviteContext)}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Название команды, например Apex Racing"
            />
            {teamLookup.found && teamLookup.team && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-foreground">
                <Info className="h-4 w-4 text-brand shrink-0" />
                <span>
                  Команда уже существует · Капитан: <strong>{teamLookup.team.captain_name}</strong> · Состав:{' '}
                  <span className="font-mono tabular-nums">
                    {teamLookup.team.members_count}/{teamLookup.team.team_limit}
                  </span>
                </span>
              </div>
            )}
            {!teamLookup.found && teamName.trim() && !inviteContext && (
              <label className="flex items-start gap-2.5 text-xs font-medium text-foreground/90 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCaptain}
                  onChange={(e) => setIsCaptain(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
                />
                <span>Я капитан этой команды (смогу генерировать инвайт-ссылки и управлять составом)</span>
              </label>
            )}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={pdnConsent}
              onChange={(e) => setPdnConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
            />
            <span>
              Подтверждаю согласие на обработку персональных данных (ФИО, телефон, госномер) и ознакомлен с правилами мероприятия.
            </span>
          </label>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={submitting}
            onClick={() => handleSave(false)}
          >
            Сохранить черновик
          </Button>
          <Button
            type="button"
            variant="default"
            size="lg"
            disabled={submitting}
            onClick={() => handleSave(true)}
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? 'Отправка...' : 'Подать заявку'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
