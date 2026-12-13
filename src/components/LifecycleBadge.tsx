import React from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import type {LifecyclePhase} from '../types';

interface LifecycleBadgeProps {
  phase: LifecyclePhase;
  kind: 'event' | 'stage';
  onDark?: boolean;
  className?: string;
}

export function getLifecycleLabel(
  t: ReturnType<typeof useLanguage>['t'],
  phase: LifecyclePhase,
  kind: 'event' | 'stage',
): string {
  const isStage = kind === 'stage';
  switch (phase) {
    case 'upcoming':
      return isStage ? t.lifecycle.stageUpcoming : t.lifecycle.eventUpcoming;
    case 'registration':
      return isStage ? t.lifecycle.stageRegistration : t.lifecycle.eventRegistration;
    case 'registration_closed':
      return isStage ? t.lifecycle.stageRegClosed : t.lifecycle.eventRegClosed;
    case 'in_progress':
      return isStage ? t.lifecycle.stageInProgress : t.lifecycle.eventInProgress;
    case 'completed':
      return isStage ? t.lifecycle.stageCompleted : t.lifecycle.eventCompleted;
    case 'cancelled':
      return isStage ? t.lifecycle.stageCancelled : t.lifecycle.eventCancelled;
  }
}

export const LifecycleBadge: React.FC<LifecycleBadgeProps> = ({
  phase,
  kind,
  onDark = false,
  className = '',
}) => {
  const {t} = useLanguage();
  const label = getLifecycleLabel(t, phase, kind);

  const toneCls = onDark
    ? phase === 'registration'
      ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100'
      : phase === 'in_progress'
        ? 'bg-[#FF5F00]/30 border-[#FF5F00]/60 text-white'
        : phase === 'registration_closed'
          ? 'bg-amber-500/25 border-amber-400/50 text-amber-100'
          : phase === 'cancelled'
            ? 'bg-red-500/25 border-red-400/50 text-red-100'
            : phase === 'completed'
              ? 'bg-white/15 border-white/25 text-slate-200'
              : 'bg-white/15 border-white/30 text-slate-100'
    : phase === 'registration'
      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
      : phase === 'in_progress'
        ? 'bg-[#FF5F00]/15 border-[#FF5F00]/35 text-[#CC4B00] dark:text-[#FF8533]'
        : phase === 'registration_closed'
          ? 'bg-amber-500/15 border-amber-500/35 text-amber-800 dark:text-amber-300'
          : phase === 'cancelled'
            ? 'bg-red-500/15 border-red-500/35 text-red-700 dark:text-red-400'
            : phase === 'completed'
              ? 'bg-slate-500/15 border-slate-500/30 text-slate-700 dark:text-slate-300'
              : 'bg-muted border-border text-muted-foreground';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-tight ${toneCls} ${className}`}
    >
      {phase === 'in_progress' && (
        <span
          className="h-1.5 w-1.5 rounded-full bg-current shrink-0"
          aria-hidden="true"
        />
      )}
      {label}
    </span>
  );
};
