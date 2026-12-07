import {CheckCircle2, Gavel, Save, Sliders} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {METRIC_LABELS} from '../i18n/ru';
import {ApiError, apiRequest} from '../lib/api';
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
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number>(initialEventId || 0);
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
    if (!user) return;
    apiRequest<{items: EventItem[]}>('/events?mine=1')
      .then((res) => {
        setEvents(res.items);
        if (initialEventId && res.items.some((e) => e.id === initialEventId)) {
          setSelectedEventId(initialEventId);
        } else if (res.items.length > 0 && !selectedEventId) {
          setSelectedEventId(res.items[0].id);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, initialEventId]);

  useEffect(() => {
    if (!selectedEventId || !user) return;
    Promise.all([
      apiRequest<{items: StageItem[]}>(`/events/${selectedEventId}/stages`),
      apiRequest<EffectiveAccess>(`/events/${selectedEventId}/my-access`),
    ])
      .then(([stRes, accRes]) => {
        setStages(stRes.items);
        setAccess(accRes);
        if (stRes.items.length > 0) setSelectedStageId(stRes.items[0].id);
      })
      .catch(() => {});
  }, [selectedEventId, user]);

  const loadStageResults = (stageId: number) => {
    if (!stageId) return;
    apiRequest<{stage: StageItem; standings: StageStandingRow[]}>(
      `/stages/${stageId}/results`,
    )
      .then((res) => {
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
      .catch((err) => setError(err.message || 'Нет доступа к результатам'));
  };

  useEffect(() => {
    if (selectedStageId && user) {
      loadStageResults(selectedStageId);
    }
  }, [selectedStageId, user]);

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">Судейская панель</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Войдите в учётную запись судьи, секретаря или организатора мероприятия.
        </p>
        <Button type="button" size="lg" onClick={onOpenAuth} className="mt-5">
          Войти
        </Button>
      </Card>
    );
  }

  const handleSaveResult = async (applicationId: number) => {
    setError(null);
    setFeedback(null);
    const entry = inputs[applicationId];
    if (!entry || entry.value.trim() === '') {
      setError('Введите числовое значение результата');
      return;
    }
    try {
      await apiRequest(`/stages/${selectedStageId}/results`, {
        method: 'POST',
        body: JSON.stringify({
          applicationId,
          metricValue: Number(entry.value),
          note: entry.note,
        }),
      });
      setFeedback('Результат сохранён и зафиксирован в журнале аудита');
      loadStageResults(selectedStageId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка сохранения результата');
    }
  };

  const handlePublishStage = async () => {
    setError(null);
    try {
      await apiRequest(
        `/events/${selectedEventId}/stages/${selectedStageId}/publish`,
        {method: 'POST'},
      );
      setFeedback('Таблица этапа опубликована для всех пользователей');
      loadStageResults(selectedStageId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка публикации');
    }
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjTarget) return;
    setError(null);
    try {
      await apiRequest(`/stages/${selectedStageId}/adjust`, {
        method: 'POST',
        body: JSON.stringify({
          applicationId: adjTarget.application_id,
          adjustedScore: adjScore ? Number(adjScore) : null,
          manualPlace: adjPlace ? Number(adjPlace) : null,
          note: adjNote,
        }),
      });
      setAdjTarget(null);
      setFeedback('Ручная корректировка организатора применена');
      loadStageResults(selectedStageId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ошибка корректировки');
    }
  };

  const currentStage = stages.find((s) => s.id === selectedStageId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <Gavel className="h-6 w-6 text-brand" />
            Внесение и публикация результатов
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Автоматический расчёт мест, обработка ничьих, корректировка организатора и аудит всех изменений.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {access?.canManageEvent && selectedStageId > 0 && (
            <Button type="button" variant="success" onClick={handlePublishStage}>
              <CheckCircle2 className="h-4 w-4" />
              Опубликовать этап
            </Button>
          )}
          {selectedEventId > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenStandings(selectedEventId)}
            >
              Открыть таблицу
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

      {events.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          У вас нет назначенных мероприятий для судейства или наблюдения.
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Мероприятие
              </label>
              <Select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(Number(e.target.value))}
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
                Этап ({currentStage ? METRIC_LABELS[currentStage.metric_type] : ''})
              </label>
              <Select
                value={selectedStageId}
                onChange={(e) => setSelectedStageId(Number(e.target.value))}
                className="font-medium"
              >
                {stages.map((st) => (
                  <option key={st.id} value={st.id}>
                    Этап {st.stage_order}: {st.title}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Место</TableHead>
                  <TableHead className="px-4">Участник / Команда</TableHead>
                  <TableHead className="px-4">Текущий расчёт</TableHead>
                  <TableHead className="px-4">Значение судьи</TableHead>
                  <TableHead className="px-4">Комментарий</TableHead>
                  <TableHead className="px-4 text-right">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {standings.map((row) => {
                  const inp = inputs[row.application_id] || {value: '', note: ''};
                  return (
                    <TableRow key={row.application_id}>
                      <TableCell className="px-4 py-3 font-mono font-bold text-foreground tabular-nums">
                        {row.judge_entries_count > 0 || row.manual_adjusted
                          ? `#${row.place}`
                          : '—'}
                        {row.is_tie && (
                          <div className="text-[11px] font-sans font-semibold text-brand">
                            Ничья
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <div className="font-semibold text-foreground">
                          {row.participant_name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {row.team_name || 'Личный зачёт'} · Оценок судей: {row.judge_entries_count}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 font-mono font-bold text-brand tabular-nums">
                        {row.judge_entries_count > 0 || row.manual_adjusted
                          ? row.score
                          : 'Пропуск'}
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <Input
                          type="number"
                          step="0.01"
                          disabled={!access?.canJudge}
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
                          disabled={!access?.canJudge}
                          value={inp.note}
                          onChange={(e) =>
                            setInputs({
                              ...inputs,
                              [row.application_id]: {...inp, note: e.target.value},
                            })
                          }
                          placeholder="Заметка..."
                          className="w-40 min-h-[34px] px-2.5 py-1.5 text-xs"
                        />
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        {access?.canJudge && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSaveResult(row.application_id)}
                          >
                            <Save className="h-3.5 w-3.5" />
                            Записать
                          </Button>
                        )}
                        {access?.canManageEvent && (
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
                            Правка
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      <Dialog open={Boolean(adjTarget)} onOpenChange={(o) => !o && setAdjTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              Ручная корректировка: {adjTarget?.participant_name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveAdjustment} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                  Итоговый балл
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
                  Место вручную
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
                Причина корректировки
              </label>
              <Input
                type="text"
                value={adjNote}
                onChange={(e) => setAdjNote(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAdjTarget(null)}>
                Отмена
              </Button>
              <Button type="submit" variant="default">
                Применить
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
