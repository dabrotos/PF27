import {AlertTriangle, Calendar, CheckCircle2, Info, MapPin} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest, createIdempotencyKey} from '../lib/api';
import {isFieldVisible, parseFieldOptions} from '../lib/formScenarios';
import {
  formatStageTimeWindow,
  getStageLifecycleState,
  pickNearestStage,
  resolveEventRegistrationState,
  resolveStageRegistrationState,
} from '../lib/stageHelpers';
import type {
  AuthUser,
  DictionaryPhoneCode,
  DictionaryPlateFormat,
  EventItem,
  FormFieldItem,
  StageItem,
} from '../types';
import {getLifecycleLabel} from './LifecycleBadge';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Dialog, DialogContent, DialogHeader, DialogTitle} from './ui/dialog';
import {Input, Select} from './ui/input';

interface ApplicationModalProps {
  open: boolean;
  onClose: () => void;
  event: EventItem;
  stages?: StageItem[];
  defaultStageId?: number | null;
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
  stages,
  defaultStageId,
  fields,
  user,
  inviteContext,
  onSuccess,
  onOpenLogin,
}) => {
  const {t, formatDate} = useLanguage();
  const [values, setValues] = useState<Record<string, string>>({});
  const [selectedStageId, setSelectedStageId] = useState<number | null>(
    defaultStageId ?? pickNearestStage(stages, event)?.id ?? null,
  );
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
    const nearest = pickNearestStage(stages, event);
    setSelectedStageId(defaultStageId ?? nearest?.id ?? null);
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
  }, [open, inviteContext, defaultStageId, stages, event]);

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
  const fieldByKey = new Map<string, FormFieldItem>();
  for (const f of fields) {
    valueByKey[f.field_key] = values[String(f.id)] || '';
    fieldByKey.set(f.field_key, f);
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
        idempotencyKey: createIdempotencyKey('app'),
        body: JSON.stringify({
          values,
          stageId: selectedStageId ?? undefined,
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
        setError(t.applicationModal.submitError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeStages = (stages || []).filter((st) => st.status !== 'cancelled');
  const nearestStage = pickNearestStage(activeStages, event);
  const activeStage =
    activeStages.find((st) => st.id === selectedStageId) ||
    nearestStage ||
    activeStages[0] ||
    null;
  const eventRegState = resolveEventRegistrationState(event);
  const activeStageRegState = activeStage
    ? resolveStageRegistrationState(activeStage, event)
    : null;
  const hasAnyOpenStage = activeStages.some(
    (st) => resolveStageRegistrationState(st, event).isOpen,
  );
  const canSubmitApplication =
    activeStages.length > 0
      ? Boolean(activeStageRegState?.isOpen)
      : eventRegState.isOpen;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-2xl max-md:h-full">
        <DialogHeader>
          <div className="text-xs text-muted-foreground">{t.applicationModal.subtitle}</div>
          <DialogTitle>{event.title}</DialogTitle>
        </DialogHeader>

        {inviteContext && (
          <Alert variant="info" className="mt-4">
            <AlertDescription>
              {t.applicationModal.inviteInfo}{' '}
              <strong>«{inviteContext.teamName}»</strong> · {t.applicationModal.captain}:{' '}
              <strong>{inviteContext.captainName}</strong>
            </AlertDescription>
          </Alert>
        )}

        {!canSubmitApplication && (
          <Alert variant="warning" className="mt-4">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-brand" />
            <AlertDescription>
              {activeStages.length > 0
                ? activeStageRegState?.reason === 'not_started_yet'
                  ? t.lifecycle.regNotOpenYetHint
                  : hasAnyOpenStage
                    ? t.applicationModal.regUnavailableStage
                    : t.lifecycle.regClosedHint
                : eventRegState.reason === 'not_started_yet'
                  ? t.lifecycle.regNotOpenYetHint
                  : t.lifecycle.regClosedHint}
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
          {activeStages.length > 0 && activeStage && (() => {
            const timeWin = formatStageTimeWindow(activeStage.start_time, activeStage.end_time);
            return (
              <div className="rounded-xl border border-brand/30 bg-brand/8 p-3.5 space-y-2 text-xs">
                <label className="block font-semibold text-foreground">
                  {t.applicationModal.stageSelectLabel}
                </label>
                {activeStages.length > 1 ? (
                  <Select
                    value={activeStage.id}
                    onChange={(e) => setSelectedStageId(Number(e.target.value))}
                  >
                    {activeStages.map((st) => {
                      const stLc = getStageLifecycleState(st, event);
                      const phaseText = getLifecycleLabel(t, stLc.phase, 'stage');
                      return (
                        <option key={st.id} value={st.id} disabled={!stLc.registration.isOpen}>
                          {st.title}
                          {nearestStage?.id === st.id
                            ? ` (${t.applicationModal.nearestStageTag})`
                            : ''}
                          {` · ${phaseText}`}
                          {st.start_date ? ` · ${formatDate(st.start_date)}` : ''}
                        </option>
                      );
                    })}
                  </Select>
                ) : (
                  <div className="font-semibold text-foreground">
                    {t.applicationModal.applyingForStage} {activeStage.title}{' '}
                    <span className="text-brand">({t.applicationModal.nearestStageTag})</span>
                  </div>
                )}
                {(activeStage.start_date || timeWin || activeStage.venue_address) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    {activeStage.start_date && (
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="h-3 w-3 text-brand" />
                        {formatDate(activeStage.start_date)}
                        {timeWin ? `, ${timeWin}` : ''}
                      </span>
                    )}
                    {activeStage.venue_address && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-brand" />
                        {activeStage.venue_address}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {!user && (
            <div className="rounded-xl border border-border bg-muted/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">
                  {t.applicationModal.guestHeader}
                </span>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="text-xs font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap"
                >
                  {t.applicationModal.alreadyHaveAccount}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground/85 mb-1">
                    {t.applicationModal.fullName}
                  </label>
                  <Input
                    type="text"
                    required
                    value={guestFullName}
                    onChange={(e) => setGuestFullName(e.target.value)}
                    placeholder={t.applicationModal.fullNamePlaceholder}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground/85 mb-1">
                    {t.applicationModal.email}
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
                  {t.applicationModal.passwordOptional}
                </label>
                <Input
                  type="password"
                  value={guestPassword}
                  onChange={(e) => setGuestPassword(e.target.value)}
                  placeholder={t.applicationModal.passwordOptionalPlaceholder}
                />
              </div>
            </div>
          )}

          {fields.map((field) => {
            if (!isFieldVisible(field, fieldByKey, valueByKey)) {
              return null;
            }

            const val = values[String(field.id)] ?? '';
            const options = parseFieldOptions(field.options_json);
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
                        aria-label={t.applicationModal.countryCode}
                        onChange={(e) => {
                          const code = e.target.value;
                          if (code && !val.startsWith(code)) {
                            setValues({...values, [field.id]: `${code} `});
                          }
                        }}
                        className="w-full sm:w-40 shrink-0 text-xs font-mono"
                      >
                        <option value="">{t.applicationModal.countryCode}</option>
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
                        plateFormats.map((p) => p.example).slice(0, 2).join(' / ') ||
                        'А123ВС777'
                      }
                      className="font-mono uppercase"
                    />
                    <div className="text-[11px] text-muted-foreground">
                      {t.applicationModal.allowedFormats}{' '}
                      {plateFormats.map((p) => `${p.country_iso}: ${p.example}`).join(' · ')}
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
                    <option value="">{t.applicationModal.selectPlaceholder}</option>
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
                    <span>{t.applicationModal.checkboxConfirm}</span>
                  </label>
                )}

                {fErr && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fErr}</p>}
              </div>
            );
          })}

          <div className="border-t border-border pt-5 space-y-3">
            <label className="block text-xs font-semibold text-foreground/90">
              {event.team_limit === 0
                ? t.applicationModal.teamOptionalUnlimited
                : t.applicationModal.teamOptional.replace('{limit}', String(event.team_limit))}
            </label>
            <Input
              type="text"
              value={teamName}
              disabled={Boolean(inviteContext)}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder={t.applicationModal.teamPlaceholder}
            />
            {teamLookup.found && teamLookup.team && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-foreground">
                <Info className="h-4 w-4 text-brand shrink-0" />
                <span>
                  {t.applicationModal.teamExists}{' '}
                  <strong>{teamLookup.team.captain_name}</strong> ·{' '}
                  {t.applicationModal.roster}{' '}
                  <span className="font-mono tabular-nums">
                    {teamLookup.team.team_limit > 0
                      ? `${teamLookup.team.members_count}/${teamLookup.team.team_limit}`
                      : teamLookup.team.members_count}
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
                <span>{t.applicationModal.iAmCaptain}</span>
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
            <span>{t.applicationModal.pdnText}</span>
          </label>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={submitting || !canSubmitApplication}
            onClick={() => handleSave(false)}
          >
            {t.applicationModal.saveDraft}
          </Button>
          <Button
            type="button"
            variant="default"
            size="lg"
            disabled={submitting || !canSubmitApplication}
            onClick={() => handleSave(true)}
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? t.applicationModal.submitting : t.applicationModal.submit}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
