import type {
  EventFormat,
  LifecyclePhase,
  RegistrationOverride,
  StageItem,
  StageMetricType,
} from '../types.ts';

export const ALLOWED_STAGE_METRICS_BY_FORMAT: Record<EventFormat, StageMetricType[]> = {
  car_audio: ['db', 'points', 'vote'],
  tuning_expo: ['vote', 'points'],
  sport: ['time', 'points'],
  city_quest: ['points', 'time'],
  quiz: ['points', 'vote'],
};

const ALL_METRICS: StageMetricType[] = ['points', 'db', 'time', 'vote'];

export function getAllowedMetricsForFormat(format?: string | null): StageMetricType[] {
  if (format && format in ALLOWED_STAGE_METRICS_BY_FORMAT) {
    return ALLOWED_STAGE_METRICS_BY_FORMAT[format as EventFormat];
  }
  return ALL_METRICS;
}

export function getDefaultMetricForFormat(format?: string | null): StageMetricType {
  const allowed = getAllowedMetricsForFormat(format);
  return allowed[0] ?? 'points';
}

export function isMetricAllowedForFormat(
  format: string | null | undefined,
  metric: string | null | undefined,
): boolean {
  if (!metric) return false;
  return getAllowedMetricsForFormat(format).includes(metric as StageMetricType);
}

export interface StageLike {
  id: number;
  stage_order: number;
  status: string;
  start_date?: string | null;
  end_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  registration_start_date?: string | null;
  application_deadline?: string | null;
  registration_override?: RegistrationOverride | string | null;
}

export interface EventScheduleLike {
  status?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  registration_start_date?: string | null;
  application_deadline?: string | null;
  registration_override?: RegistrationOverride | string | null;
}

export type RegistrationReason =
  | 'cancelled'
  | 'not_published'
  | 'ended'
  | 'forced_open'
  | 'forced_closed'
  | 'not_started_yet'
  | 'deadline_passed'
  | 'scheduled_open';

export interface RegistrationState {
  isOpen: boolean;
  reason: RegistrationReason;
  isManualOverride: boolean;
  override: RegistrationOverride;
  effectiveRegStart: string | null;
  effectiveDeadline: string | null;
  effectiveStartDate: string | null;
  effectiveEndDate: string | null;
}

export interface LifecycleState {
  phase: LifecyclePhase;
  registration: RegistrationState;
}

export function getLocalDateIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getLocalTimeHm(now: Date): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function normalizeDateStr(val?: string | null): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

function normalizeOverride(val?: string | null): RegistrationOverride {
  if (val === 'open' || val === 'closed') return val;
  return null;
}

export function resolveEventRegistrationState(
  event?: EventScheduleLike | null,
  now: Date = new Date(),
): RegistrationState {
  const today = getLocalDateIso(now);
  const effectiveStartDate = normalizeDateStr(event?.start_date);
  const effectiveEndDate = normalizeDateStr(event?.end_date) || effectiveStartDate;
  const effectiveRegStart = normalizeDateStr(event?.registration_start_date);
  const effectiveDeadline = normalizeDateStr(event?.application_deadline) || effectiveStartDate;
  const override = normalizeOverride(event?.registration_override ?? null);

  if (event?.status === 'cancelled') {
    return {
      isOpen: false,
      reason: 'cancelled',
      isManualOverride: false,
      override,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }
  if (event?.status && event.status !== 'published') {
    return {
      isOpen: false,
      reason: 'not_published',
      isManualOverride: false,
      override,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }
  if (effectiveEndDate && today > effectiveEndDate) {
    return {
      isOpen: false,
      reason: 'ended',
      isManualOverride: false,
      override,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }

  if (override === 'closed') {
    return {
      isOpen: false,
      reason: 'forced_closed',
      isManualOverride: true,
      override,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }
  if (override === 'open') {
    return {
      isOpen: true,
      reason: 'forced_open',
      isManualOverride: true,
      override,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }

  if (effectiveRegStart && today < effectiveRegStart) {
    return {
      isOpen: false,
      reason: 'not_started_yet',
      isManualOverride: false,
      override: null,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }

  if (effectiveDeadline && today > effectiveDeadline) {
    return {
      isOpen: false,
      reason: 'deadline_passed',
      isManualOverride: false,
      override: null,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }

  return {
    isOpen: true,
    reason: 'scheduled_open',
    isManualOverride: false,
    override: null,
    effectiveRegStart,
    effectiveDeadline,
    effectiveStartDate,
    effectiveEndDate,
  };
}

export function resolveStageRegistrationState(
  stage?: Partial<StageLike> | null,
  event?: EventScheduleLike | null,
  now: Date = new Date(),
): RegistrationState {
  const today = getLocalDateIso(now);
  const effectiveStartDate =
    normalizeDateStr(stage?.start_date) || normalizeDateStr(event?.start_date);
  const effectiveEndDate =
    normalizeDateStr(stage?.end_date) ||
    normalizeDateStr(stage?.start_date) ||
    normalizeDateStr(event?.end_date) ||
    normalizeDateStr(event?.start_date);
  const stageRegStart = normalizeDateStr(stage?.registration_start_date);
  const eventRegStart = normalizeDateStr(event?.registration_start_date);
  const effectiveRegStart = stageRegStart || eventRegStart;
  const effectiveDeadline =
    normalizeDateStr(stage?.application_deadline) ||
    normalizeDateStr(event?.application_deadline) ||
    effectiveStartDate;

  const stageOverride = normalizeOverride(stage?.registration_override ?? null);
  const eventOverride = normalizeOverride(event?.registration_override ?? null);
  const effectiveOverride: RegistrationOverride =
    stageOverride !== null ? stageOverride : stageRegStart ? null : eventOverride;

  if (stage?.status === 'cancelled' || event?.status === 'cancelled') {
    return {
      isOpen: false,
      reason: 'cancelled',
      isManualOverride: false,
      override: stageOverride,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }
  if (event?.status && event.status !== 'published') {
    return {
      isOpen: false,
      reason: 'not_published',
      isManualOverride: false,
      override: stageOverride,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }
  if (effectiveEndDate && today > effectiveEndDate) {
    return {
      isOpen: false,
      reason: 'ended',
      isManualOverride: false,
      override: stageOverride,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }

  if (stageOverride === 'closed' || (stageOverride === null && eventOverride === 'closed')) {
    return {
      isOpen: false,
      reason: 'forced_closed',
      isManualOverride: true,
      override: stageOverride ?? eventOverride,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }

  if (stageOverride === 'open' || (stageOverride === null && !stageRegStart && eventOverride === 'open')) {
    return {
      isOpen: true,
      reason: 'forced_open',
      isManualOverride: true,
      override: stageOverride ?? eventOverride,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }

  if (effectiveRegStart && today < effectiveRegStart) {
    return {
      isOpen: false,
      reason: 'not_started_yet',
      isManualOverride: false,
      override: effectiveOverride,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }

  if (effectiveDeadline && today > effectiveDeadline) {
    return {
      isOpen: false,
      reason: 'deadline_passed',
      isManualOverride: false,
      override: effectiveOverride,
      effectiveRegStart,
      effectiveDeadline,
      effectiveStartDate,
      effectiveEndDate,
    };
  }

  return {
    isOpen: true,
    reason: 'scheduled_open',
    isManualOverride: false,
    override: effectiveOverride,
    effectiveRegStart,
    effectiveDeadline,
    effectiveStartDate,
    effectiveEndDate,
  };
}

export function getStageLifecycleState(
  stage?: Partial<StageLike> | null,
  event?: EventScheduleLike | null,
  now: Date = new Date(),
): LifecycleState {
  const today = getLocalDateIso(now);
  const registration = resolveStageRegistrationState(stage, event, now);

  if (stage?.status === 'cancelled' || event?.status === 'cancelled') {
    return {phase: 'cancelled', registration};
  }
  if (registration.effectiveEndDate && today > registration.effectiveEndDate) {
    return {phase: 'completed', registration};
  }
  if (
    registration.effectiveStartDate &&
    today >= registration.effectiveStartDate &&
    (!registration.effectiveEndDate || today <= registration.effectiveEndDate)
  ) {
    return {phase: 'in_progress', registration};
  }
  if (registration.isOpen) {
    return {phase: 'registration', registration};
  }
  if (
    registration.reason === 'deadline_passed' ||
    registration.reason === 'forced_closed'
  ) {
    return {phase: 'registration_closed', registration};
  }
  return {phase: 'upcoming', registration};
}

export function getEventLifecycleState(
  event?: EventScheduleLike | null,
  stages?: StageLike[] | null,
  now: Date = new Date(),
): LifecycleState {
  const today = getLocalDateIso(now);
  const eventReg = resolveEventRegistrationState(event, now);

  if (event?.status === 'cancelled') {
    return {phase: 'cancelled', registration: eventReg};
  }

  const stageList = stages || [];
  const activeStages = stageList.filter((st) => st.status !== 'cancelled');

  if (stageList.length > 0 && activeStages.length === 0) {
    return {phase: 'cancelled', registration: {...eventReg, isOpen: false, reason: 'cancelled'}};
  }

  if (eventReg.effectiveEndDate && today > eventReg.effectiveEndDate) {
    return {phase: 'completed', registration: eventReg};
  }

  if (activeStages.length > 0) {
    const stageStates = activeStages.map((st) => getStageLifecycleState(st, event, now));
    if (stageStates.every((s) => s.phase === 'completed')) {
      return {phase: 'completed', registration: {...eventReg, isOpen: false, reason: 'ended'}};
    }
    if (
      (eventReg.effectiveStartDate &&
        today >= eventReg.effectiveStartDate &&
        (!eventReg.effectiveEndDate || today <= eventReg.effectiveEndDate)) ||
      stageStates.some((s) => s.phase === 'in_progress')
    ) {
      return {phase: 'in_progress', registration: eventReg};
    }
    const openStageState = stageStates.find((s) => s.registration.isOpen);
    if (openStageState) {
      return {phase: 'registration', registration: openStageState.registration};
    }
    if (
      stageStates.every(
        (s) =>
          s.phase === 'registration_closed' ||
          s.phase === 'completed' ||
          s.registration.reason === 'deadline_passed' ||
          s.registration.reason === 'forced_closed',
      )
    ) {
      const closedStageReg = stageStates.find(
        (s) => s.phase === 'registration_closed',
      )?.registration;
      return {
        phase: 'registration_closed',
        registration: closedStageReg || {...eventReg, isOpen: false},
      };
    }
    const upcomingStageState = stageStates.find((s) => s.phase === 'upcoming');
    return {
      phase: 'upcoming',
      registration: upcomingStageState?.registration || eventReg,
    };
  }

  if (
    eventReg.effectiveStartDate &&
    today >= eventReg.effectiveStartDate &&
    (!eventReg.effectiveEndDate || today <= eventReg.effectiveEndDate)
  ) {
    return {phase: 'in_progress', registration: eventReg};
  }

  if (eventReg.isOpen) {
    return {phase: 'registration', registration: eventReg};
  }
  if (eventReg.reason === 'deadline_passed' || eventReg.reason === 'forced_closed') {
    return {phase: 'registration_closed', registration: eventReg};
  }
  return {phase: 'upcoming', registration: eventReg};
}

function compareStagesBySchedule(a: StageLike, b: StageLike): number {
  const dateA = a.start_date || '9999-12-31';
  const dateB = b.start_date || '9999-12-31';
  if (dateA !== dateB) return dateA.localeCompare(dateB);

  const timeA = a.start_time || '23:59';
  const timeB = b.start_time || '23:59';
  if (timeA !== timeB) return timeA.localeCompare(timeB);

  if (Number(a.stage_order) !== Number(b.stage_order)) {
    return Number(a.stage_order) - Number(b.stage_order);
  }
  return Number(a.id) - Number(b.id);
}

export function pickNearestStage<T extends StageLike>(
  stages: T[] | null | undefined,
  event?: EventScheduleLike | null,
  now: Date = new Date(),
): T | null {
  if (!stages || stages.length === 0) return null;
  const activeStages = stages.filter((st) => st.status !== 'cancelled');
  if (activeStages.length === 0) return null;

  const today = getLocalDateIso(now);
  const sorted = [...activeStages].sort(compareStagesBySchedule);

  // 1. Prefer nearest upcoming/ongoing stage whose registration is currently open
  const regOpenStages = sorted.filter((st) => {
    const lc = getStageLifecycleState(st, event, now);
    return lc.phase !== 'completed' && lc.registration.isOpen;
  });
  if (regOpenStages.length > 0) {
    return regOpenStages[0];
  }

  // 2. Otherwise nearest non-completed, non-published stage (upcoming / in_progress / registration_closed)
  const openAndUpcoming = sorted.filter((st) => {
    if (st.status === 'published') return false;
    const effectiveEnd = st.end_date || st.start_date || event?.end_date || event?.start_date;
    return !effectiveEnd || effectiveEnd >= today;
  });
  if (openAndUpcoming.length > 0) {
    return openAndUpcoming[0];
  }

  // 3. Otherwise any upcoming non-ended stage (even if results published early)
  const upcomingAny = sorted.filter((st) => {
    const effectiveEnd = st.end_date || st.start_date || event?.end_date || event?.start_date;
    return !effectiveEnd || effectiveEnd >= today;
  });
  if (upcomingAny.length > 0) {
    return upcomingAny[0];
  }

  // 4. Otherwise fallback to non-published or first stage
  const openAny = sorted.filter((st) => st.status !== 'published');
  if (openAny.length > 0) {
    return openAny[0];
  }

  return (
    [...activeStages].sort(
      (a, b) => Number(a.stage_order) - Number(b.stage_order) || Number(a.id) - Number(b.id),
    )[0] ?? null
  );
}

export function hasEventEnded(
  event?: {start_date?: string | null; end_date?: string | null} | null,
  now: Date = new Date(),
): boolean {
  const endDate =
    normalizeDateStr(event?.end_date) || normalizeDateStr(event?.start_date);
  if (!endDate) return false;
  return getLocalDateIso(now) > endDate;
}

export function hasStageEnded(
  stage?: {start_date?: string | null; end_date?: string | null} | null,
  event?: {start_date?: string | null; end_date?: string | null} | null,
  now: Date = new Date(),
): boolean {
  const endDate =
    normalizeDateStr(stage?.end_date) ||
    normalizeDateStr(stage?.start_date) ||
    normalizeDateStr(event?.end_date) ||
    normalizeDateStr(event?.start_date);
  if (!endDate) return false;
  return getLocalDateIso(now) > endDate;
}

export function hasEventStarted(
  event?: {start_date?: string | null} | null,
  now: Date = new Date(),
): boolean {
  const startDate = typeof event?.start_date === 'string' ? event.start_date.trim() : '';
  if (!startDate) return false;
  return startDate <= getLocalDateIso(now);
}

export function hasStageStarted(
  stage?: {
    start_date?: string | null;
    start_time?: string | null;
    status?: string | null;
  } | null,
  event?: {start_date?: string | null} | null,
  now: Date = new Date(),
): boolean {
  if (!stage) return false;
  if (stage.status === 'published') return true;
  const effectiveDate =
    (typeof stage.start_date === 'string' && stage.start_date.trim()) ||
    (typeof event?.start_date === 'string' && event.start_date.trim()) ||
    '';
  if (!effectiveDate) return false;
  const today = getLocalDateIso(now);
  if (effectiveDate < today) return true;
  if (effectiveDate > today) return false;
  const startTime = typeof stage.start_time === 'string' ? stage.start_time.trim() : '';
  if (startTime && /^\d{2}:\d{2}$/.test(startTime)) {
    return getLocalTimeHm(now) >= startTime;
  }
  return true;
}

export function formatStageTimeWindow(
  startTime?: string | null,
  endTime?: string | null,
): string | null {
  const s = typeof startTime === 'string' ? startTime.trim() : '';
  const e = typeof endTime === 'string' ? endTime.trim() : '';
  if (s && e) return `${s} – ${e}`;
  if (s) return s;
  if (e) return e;
  return null;
}

export function getStageEffectiveEndDate(stage?: Partial<StageItem> | null): string | null {
  if (!stage) return null;
  return stage.end_date || stage.start_date || null;
}
