import {CheckCircle2, Gavel, Save, Sliders} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest, createIdempotencyKey} from '../lib/api';
import type {AuthUser, EffectiveAccess, EventItem, StageItem} from '../types';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Card} from './ui/card';
import {Dialog, DialogContent, DialogHeader, DialogTitle} from './ui/dialog';
import {Input, Select} from './ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';

interface JudgingViewProps {
  user: AuthUser | null;
  initialEventId?: number | null;
  onOpenAuth: () => void;
  onOpenStandings: (eventId: number) => void;
}

interface StageStandingRow {
  application_id: number;
  participant_name: string;
  team_name: string | null;
  raw_metric: number | null;
  score: number;
  place: number;
  is_tie: boolean;
  manual_adjusted: boolean;
  judge_entries_count: number;
  note: string | null;
}

export const JudgingView: React.FC<JudgingViewProps> = ({
  user,
  initialEventId,
  onOpenAuth,
  onOpenStandings,
}) => {
  const {t, getMetricLabel} = useLanguage();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<number>(0);
  const [stages, setStages] = useState<StageItem[]>([]);
  const [selectedStageId, setSelectedStageId] = useState<number>(0);
  const [access, setAccess] = useState<EffectiveAccess | null>(null);
  const [standings, setStandings] = useState<StageStandingRow[]>([]);
  const [inputs, setInputs] = useState<Record<number, {value: string; note: string}>>({});
  const [adjTarget, setAdjTarget] = useState<StageStandingRow | null>(null);
  const [adjScore, setAdjScore] = useState('');
  const [adjPlace, setAdjPlace] = useState('');
  const [adjNote, setAdjNote] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setEvents([]);
      setEventsLoaded(false);
      setSelectedEventId(0);
      setStages([]);
      setSelectedStageId(0);
      setAccess(null);
      setStandings([]);
      setInputs({});
      setError(null);
      return;
    }

    let cancelled = false;
    setEventsLoaded(false);
    setError(null);
    apiRequest<{items: EventItem[]}>('/events?mine=1')
      .then((res) => {
        if (cancelled) return;
        setEvents(res.items);
        setSelectedEventId((prev) => {
          if (initialEventId && res.items.some((e) => e.id === initialEventId)) {
            return initialEventId;
          }
          if (prev && res.items.some((e) => e.id === prev)) {
            return prev;
          }
          return res.items.length > 0 ? res.items[0].id : 0;
        });
        setEventsLoaded(true);
      })
      .catch((err) => {
        if (cancelled) return;
        setEventsLoaded(true);
        setError(err instanceof ApiError ? err.message : t.judging.errNoAccess);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, initialEventId, t.judging.errNoAccess]);

  useEffect(() => {
    if (!user || !eventsLoaded || !selectedEventId) {
      if (!selectedEventId) {
        setStages([]);
        setSelectedStageId(0);
        setAccess(null);
        setStandings([]);
        setInputs({});
      }
      return;
    }

    let cancelled = false;
    setError(null);
    setFeedback(null);
    Promise.all([
      apiRequest<{items: StageItem[]}>(`/events/${selectedEventId}/stages`),
      apiRequest<EffectiveAccess>(`/events/${selectedEventId}/my-access`),
    ])
      .then(([stRes, accRes]) => {
        if (cancelled) return;
        setStages(stRes.items);
        setAccess(accRes);
        if (stRes.items.length > 0) {
          const firstActive = stRes.items.find((s) => s.status !== 'cancelled') || stRes.items[0];
          setSelectedStageId(firstActive.id);
        } else {
          setSelectedStageId(0);
          setStandings([]);
          setInputs({});
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setStages([]);
        setSelectedStageId(0);
        setStandings([]);
        setInputs({});
        setError(err instanceof ApiError ? err.message : t.judging.errNoAccess);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedEventId, eventsLoaded, user, t.judging.errNoAccess]);

  const loadStageResults = (stageId: number, options?: {cancelled?: () => boolean}) => {
    if (!stageId) return;
    setError(null);
    apiRequest<{stage: StageItem; standings: StageStandingRow[]}>(
      `/stages/${stageId}/results`,
    )
      .then((res) => {
        if (options?.cancelled?.()) return;
        setStandings(res.standings);
        const initInputs: Record<number, {value: string; note: string}> = {};
        for (const row of res.standings) {
          initInputs[row.application_id] = {
            value: row.raw_metric !== null ? String(row.raw_metric) : '',
            note: row.note && row.note !== 'Этап пропущен' ? row.note : '',
          };
        }
        setInputs(initInputs);
      })
      .catch((err) => {
        if (options?.cancelled?.()) return;
        setStandings([]);
        setError(err instanceof ApiError ? err.message : t.judging.errNoAccess);
      });
  };

  useEffect(() => {
    if (!selectedStageId || !user || !access) return;
    if (!access.canObserve) {
      setStandings([]);
      setInputs({});
      setError(t.judging.errNoAccess);
      return;
    }
    let cancelled = false;
    loadStageResults(selectedStageId, {cancelled: () => cancelled});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStageId, user, access?.canObserve]);

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">{t.judging.guestTitle}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.judging.guestDesc}</p>
        <Button type="button" size="lg" onClick={onOpenAuth} className="mt-5">
          {t.judging.loginBtn}
        </Button>
      </Card>
    );
  }

  const currentStage = stages.find((s) => s.id === selectedStageId);
  const isCurrentStageCancelled = currentStage?.status === 'cancelled';

  const handleSaveResult = async (applicationId: number) => {
    if (isCurrentStageCancelled) {
      setError(t.judging.stageCancelledNotice);
      return;
    }
    setError(null);
    setFeedback(null);
    const entry = inputs[applicationId];
    if (!entry || entry.value.trim() === '') {
      setError(t.judging.errNum);
      return;
    }
    try {
      await apiRequest(`/stages/${selectedStageId}/results`, {
        method: 'POST',
        idempotencyKey: createIdempotencyKey('score'),
        body: JSON.stringify({
          applicationId,
          metricValue: Number(entry.value),
          note: entry.note,
        }),
      });
      setFeedback(t.judging.msgSaved);
      loadStageResults(selectedStageId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.judging.errSave);
    }
  };

  const handlePublishStage = async () => {
    if (isCurrentStageCancelled) {
      setError(t.judging.stageCancelledNotice);
      return;
    }
    setError(null);
    try {
      await apiRequest(
        `/events/${selectedEventId}/stages/${selectedStageId}/publish`,
        {
          method: 'POST',
          idempotencyKey: createIdempotencyKey('pub-stage'),
          body: JSON.stringify({}),
        },
      );
      setFeedback(t.judging.msgPublished);
      loadStageResults(selectedStageId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.judging.errPublish);
    }
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjTarget) return;
    if (isCurrentStageCancelled) {
      setError(t.judging.stageCancelledNotice);
      return;
    }
    setError(null);
    try {
      await apiRequest(`/stages/${selectedStageId}/adjust`, {
        method: 'POST',
        idempotencyKey: createIdempotencyKey('adjust'),
        body: JSON.stringify({
          applicationId: adjTarget.application_id,
          adjustedScore: adjScore ? Number(adjScore) : null,
          manualPlace: adjPlace ? Number(adjPlace) : null,
          note: adjNote,
        }),
      });
      setAdjTarget(null);
      setFeedback(t.judging.msgAdjusted);
      loadStageResults(selectedStageId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.judging.errAdjust);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <Gavel className="h-6 w-6 text-brand" />
            {t.judging.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.judging.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {access?.canManageEvent && selectedStageId > 0 && !isCurrentStageCancelled && (
            <Button type="button" variant="success" onClick={handlePublishStage}>
              <CheckCircle2 className="h-4 w-4" />
              {t.judging.publishStageBtn}
            </Button>
          )}
          {selectedEventId > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenStandings(selectedEventId)}
            >
              {t.judging.openTableBtn}
            </Button>
          )}
        </div>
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
      {isCurrentStageCancelled && (
        <Alert variant="destructive">
          <AlertDescription>{t.judging.stageCancelledNotice}</AlertDescription>
        </Alert>
      )}

      {events.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          {t.judging.noEvents}
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {t.judging.eventLabel}
              </label>
              <Select
                value={selectedEventId}
                onChange={(e) => {
                  setError(null);
                  setFeedback(null);
                  setSelectedEventId(Number(e.target.value));
                }}
                className="font-medium"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {t.judging.stageLabel} (
                {currentStage ? getMetricLabel(currentStage.metric_type) : ''})
              </label>
              <Select
                value={selectedStageId}
                disabled={stages.length === 0}
                onChange={(e) => {
                  setError(null);
                  setFeedback(null);
                  setSelectedStageId(Number(e.target.value));
                }}
                className="font-medium"
              >
                {stages.length === 0 ? (
                  <option value={0}>—</option>
                ) : (
                  stages.map((st) => (
                    <option key={st.id} value={st.id}>
                      {t.standings.stagePrefix} {st.stage_order}: {st.title}
                      {st.status === 'cancelled' ? ` (${t.organizer.statusCancelled})` : ''}
                    </option>
                  ))
                )}
              </Select>
            </div>
          </div>

          {stages.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              {t.judging.noStagesForEvent}
            </Card>
          ) : (
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">{t.judging.colPlace}</TableHead>
                  <TableHead className="px-4">{t.judging.colParticipant}</TableHead>
                  <TableHead className="px-4">{t.judging.colCurrentCalc}</TableHead>
                  <TableHead className="px-4">{t.judging.colJudgeVal}</TableHead>
                  <TableHead className="px-4">{t.judging.colComment}</TableHead>
                  <TableHead className="px-4 text-right">{t.judging.colActions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {standings.map((row) => {
                  const inp = inputs[row.application_id] || {value: '', note: ''};
                  const canScoreStage = Boolean(access?.canJudge) && !isCurrentStageCancelled;
                  const canAdjustStage = Boolean(access?.canManageEvent) && !isCurrentStageCancelled;
                  return (
                    <TableRow key={row.application_id}>
                      <TableCell className="px-4 py-3 font-mono font-bold text-foreground tabular-nums">
                        {row.judge_entries_count > 0 || row.manual_adjusted
                          ? `#${row.place}`
                          : '—'}
                        {row.is_tie && (
                          <div className="text-[11px] font-sans font-semibold text-brand">
                            {t.judging.tie}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <div className="font-semibold text-foreground">
                          {row.participant_name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {row.team_name || t.judging.personalEntry} · {t.judging.judgeRatings}{' '}
                          {row.judge_entries_count}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 font-mono font-bold text-brand tabular-nums">
                        {row.judge_entries_count > 0 || row.manual_adjusted
                          ? row.score
                          : t.judging.skipped}
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <Input
                          type="number"
                          step="0.01"
                          disabled={!canScoreStage}
                          value={inp.value}
                          onChange={(e) =>
                            setInputs({
                              ...inputs,
                              [row.application_id]: {...inp, value: e.target.value},
                            })
                          }
                          placeholder="0.00"
                          className="w-28 min-h-[34px] px-2.5 py-1.5 font-mono"
                        />
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <Input
                          type="text"
                          disabled={!canScoreStage}
                          value={inp.note}
                          onChange={(e) =>
                            setInputs({
                              ...inputs,
                              [row.application_id]: {...inp, note: e.target.value},
                            })
                          }
                          placeholder={t.judging.notePlaceholder}
                          className="w-40 min-h-[34px] px-2.5 py-1.5 text-xs"
                        />
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        {canScoreStage && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSaveResult(row.application_id)}
                          >
                            <Save className="h-3.5 w-3.5" />
                            {t.judging.saveBtn}
                          </Button>
                        )}
                        {canAdjustStage && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setAdjTarget(row);
                              setAdjScore(String(row.score || ''));
                              setAdjPlace(String(row.place || ''));
                              setAdjNote(row.note || '');
                            }}
                          >
                            <Sliders className="h-3.5 w-3.5" />
                            {t.judging.adjustBtn}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
          )}
        </>
      )}

      <Dialog open={Boolean(adjTarget)} onOpenChange={(o) => !o && setAdjTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              {t.judging.adjModalTitle} {adjTarget?.participant_name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveAdjustment} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                  {t.judging.adjScoreLabel}
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={adjScore}
                  onChange={(e) => setAdjScore(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                  {t.judging.adjPlaceLabel}
                </label>
                <Input
                  type="number"
                  min={1}
                  value={adjPlace}
                  onChange={(e) => setAdjPlace(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1">
                {t.judging.adjReasonLabel}
              </label>
              <Input
                type="text"
                value={adjNote}
                onChange={(e) => setAdjNote(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAdjTarget(null)}>
                {t.judging.cancelBtn}
              </Button>
              <Button type="submit" variant="default">
                {t.judging.applyBtn}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
