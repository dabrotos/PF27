import {Download, FileSpreadsheet, FileText, Lock, Trophy} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {apiRequest} from '../lib/api';
import type {AuthUser, EventItem, StageItem} from '../types';
import {Button} from './ui/button';
import {Card} from './ui/card';
import {Select} from './ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import {TabsList, TabsTrigger} from './ui/tabs';

interface StandingsViewProps {
  initialEventId?: number | null;
  user: AuthUser | null;
  onOpenAuth: () => void;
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

interface SeasonStandingRow {
  application_id: number;
  participant_name: string;
  team_name: string | null;
  score: number;
  place: number;
  tie_note: string | null;
  rule_version: number;
  published_at: string;
}

export const StandingsView: React.FC<StandingsViewProps> = ({
  initialEventId,
  user,
  onOpenAuth,
}) => {
  const {t, lang, formatDate, getFormatLabel, getMetricLabel, getCityName} = useLanguage();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number>(initialEventId || 1);
  const [stages, setStages] = useState<StageItem[]>([]);
  const [activeTab, setActiveTab] = useState<'season' | number>('season');
  const [stageStandings, setStageStandings] = useState<{
    published: boolean;
    stage?: StageItem;
    standings: StageStandingRow[];
  }>({published: false, standings: []});
  const [seasonStandings, setSeasonStandings] = useState<{
    published: boolean;
    standings: SeasonStandingRow[];
  }>({published: false, standings: []});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialEventId) setSelectedEventId(initialEventId);
  }, [initialEventId]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{items: EventItem[]}>('/events')
      .then((res) => {
        setEvents(res.items);
        if (!initialEventId && res.items.length > 0) {
          setSelectedEventId(res.items[0].id);
        }
      })
      .catch(() => {});
  }, [initialEventId, user]);

  useEffect(() => {
    if (!user || !selectedEventId) return;
    setLoading(true);
    Promise.all([
      apiRequest<{items: StageItem[]}>(`/events/${selectedEventId}/stages`),
      apiRequest<{published: boolean; standings: SeasonStandingRow[]}>(
        `/events/${selectedEventId}/standings`,
      ),
    ])
      .then(([stRes, seasonRes]) => {
        setStages(stRes.items);
        setSeasonStandings(seasonRes);
        if (!seasonRes.published && stRes.items.length > 0) {
          const pubStage = stRes.items.find((s) => s.status === 'published') || stRes.items[0];
          setActiveTab(pubStage.id);
        } else {
          setActiveTab('season');
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedEventId, user]);

  useEffect(() => {
    if (!user || activeTab === 'season' || !selectedEventId) return;
    apiRequest<{published: boolean; stage: StageItem; standings: StageStandingRow[]}>(
      `/events/${selectedEventId}/stages/${activeTab}/standings`,
    )
      .then((res) => setStageStandings(res))
      .catch(() => {});
  }, [activeTab, selectedEventId, user]);

  if (!user) {
    return (
      <Card variant="matte" className="mx-auto max-w-lg p-10 text-center">
        <Lock className="mx-auto h-10 w-10 text-brand" />
        <h2 className="mt-4 text-lg font-bold text-foreground">{t.standings.guestTitle}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t.standings.guestDesc}</p>
        <Button type="button" size="lg" onClick={onOpenAuth} className="mt-5">
          {t.standings.loginBtn}
        </Button>
      </Card>
    );
  }

  const currentEvent = events.find((e) => e.id === selectedEventId);

  const handleExport = async (format: 'xlsx' | 'csv' | 'pdf') => {
    const {exportToCsv, exportToExcel, exportToPdf} = await import('../lib/exportUtils');
    const title = currentEvent?.title || `Event ${selectedEventId}`;
    if (activeTab === 'season') {
      const headers =
        lang === 'en'
          ? ['Place', 'Participant', 'Team', 'Final Score', 'Note', 'Rule Version']
          : ['Место', 'Участник', 'Команда', 'Итоговый балл', 'Примечание', 'Версия правила'];
      const rows = seasonStandings.standings.map((r) => [
        r.place,
        r.participant_name,
        r.team_name || t.standings.personalEntry,
        r.score,
        r.tie_note || '',
        `v${r.rule_version}`,
      ]);
      const base = `${lang === 'en' ? 'Season' : 'Итог_сезона'}_${title}`;
      if (format === 'xlsx') exportToExcel(base, t.standings.seasonTab, headers, rows);
      else if (format === 'csv') exportToCsv(base, headers, rows);
      else
        exportToPdf(
          base,
          `${t.standings.seasonTab}: ${title}`,
          t.standings.title,
          headers,
          rows,
        );
    } else {
      const st = stageStandings.stage;
      const headers =
        lang === 'en'
          ? ['Place', 'Participant', 'Team', 'Result', 'Judges', 'Note']
          : ['Место', 'Участник', 'Команда', 'Результат', 'Судей', 'Примечание'];
      const rows = stageStandings.standings.map((r) => [
        r.judge_entries_count > 0 || r.manual_adjusted ? r.place : '—',
        r.participant_name,
        r.team_name || t.standings.personalEntry,
        r.judge_entries_count > 0 || r.manual_adjusted ? r.score : t.standings.skipped,
        r.judge_entries_count,
        r.is_tie ? t.standings.tie : r.note || '',
      ]);
      const base = `${t.standings.stagePrefix}_${st?.stage_order || activeTab}_${title}`;
      if (format === 'xlsx') exportToExcel(base, t.standings.stagePrefix, headers, rows);
      else if (format === 'csv') exportToCsv(base, headers, rows);
      else
        exportToPdf(
          base,
          `${title} — ${st?.title || ''}`,
          getMetricLabel(st?.metric_type || 'points'),
          headers,
          rows,
        );
    }
  };

  const podiumRows = React.useMemo(() => {
    if (activeTab === 'season') {
      if (!seasonStandings.published) return [];
      return seasonStandings.standings.slice(0, 3).map((r) => ({
        id: r.application_id,
        place: r.place,
        name: r.participant_name,
        team: r.team_name || t.standings.personalEntry,
        score: r.score,
        note: r.tie_note || `${t.standings.rulePrefix}${r.rule_version}`,
      }));
    }
    if (!stageStandings.published) return [];
    return stageStandings.standings
      .filter((r) => r.judge_entries_count > 0 || r.manual_adjusted)
      .slice(0, 3)
      .map((r) => ({
        id: r.application_id,
        place: r.place,
        name: r.participant_name,
        team: r.team_name || t.standings.personalEntry,
        score: r.score,
        note: r.is_tie
          ? t.standings.tie
          : getMetricLabel(stageStandings.stage?.metric_type || 'points'),
      }));
  }, [activeTab, seasonStandings, stageStandings, t, getMetricLabel]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="font-mono text-xs text-brand">{t.standings.badge}</div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {t.standings.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.standings.subtitle}</p>
        </div>

        <div className="w-full md:w-80">
          <label className="block text-xs font-semibold text-muted-foreground mb-1">
            {t.standings.selectEvent}
          </label>
          <Select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(Number(e.target.value))}
            className="min-h-[42px] font-medium"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({getCityName(ev)})
              </option>
            ))}
          </Select>
        </div>
      </div>

      {currentEvent && (
        <Card variant="framed" className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="min-w-0 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{currentEvent.title}</span> ·{' '}
            {getFormatLabel(currentEvent.format)} · {getCityName(currentEvent)} ·{' '}
            <span className="font-mono tabular-nums">{formatDate(currentEvent.start_date)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => handleExport('xlsx')}>
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Excel
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => handleExport('csv')}>
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              CSV
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => handleExport('pdf')}>
              <FileText className="h-3.5 w-3.5 text-brand" />
              PDF
            </Button>
          </div>
        </Card>
      )}

      <TabsList>
        <TabsTrigger active={activeTab === 'season'} onClick={() => setActiveTab('season')}>
          <Trophy className="h-3.5 w-3.5" />
          {t.standings.seasonTab}
        </TabsTrigger>
        {stages.map((st) => (
          <TabsTrigger
            key={st.id}
            active={activeTab === st.id}
            onClick={() => setActiveTab(st.id)}
          >
            {t.standings.stagePrefix} {st.stage_order}: {st.title}
          </TabsTrigger>
        ))}
      </TabsList>

      {!loading && podiumRows.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {podiumRows.map((row, idx) => {
            const isLeader = idx === 0;
            return (
              <Card
                key={row.id}
                variant={isLeader ? 'matte' : 'default'}
                interactive
                className="p-5 sm:p-6 flex flex-col justify-between gap-4 animate-ios-card"
                style={{animationDelay: `${idx * 45}ms`}}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className={`font-display font-bold truncate ${
                        isLeader ? 'text-lg text-foreground' : 'text-base text-foreground'
                      }`}
                    >
                      {row.name}
                    </div>
                    <div className="mt-0.5 text-xs truncate text-muted-foreground">
                      {row.team}
                    </div>
                  </div>
                  <span
                    className={
                      isLeader
                        ? 'inline-flex h-8 min-w-[2.25rem] shrink-0 items-center justify-center rounded-full bg-primary px-2.5 font-mono text-sm font-bold text-primary-foreground tabular-nums shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)]'
                        : 'inline-flex h-8 min-w-[2.25rem] shrink-0 items-center justify-center rounded-full border border-white/60 dark:border-white/25 bg-white/50 dark:bg-white/10 px-2.5 font-mono text-xs font-bold text-foreground tabular-nums'
                    }
                  >
                    {String(row.place).padStart(2, '0')}
                  </span>
                </div>

                <div className="flex items-baseline justify-between border-t border-slate-900/10 dark:border-white/15 pt-3">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {row.note}
                  </span>
                  <span
                    className={`font-display font-extrabold tabular-nums ${
                      isLeader ? 'text-2xl text-brand' : 'text-xl text-foreground'
                    }`}
                  >
                    {row.score}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card key={String(activeTab)} className="overflow-hidden animate-ios-tab">
        {loading ? (
          <div className="p-8 text-sm text-muted-foreground">{t.standings.loading}</div>
        ) : activeTab === 'season' ? (
          !seasonStandings.published ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              {t.standings.seasonUnpublished}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">{t.standings.colPlace}</TableHead>
                  <TableHead>{t.standings.colParticipant}</TableHead>
                  <TableHead>{t.standings.colTeam}</TableHead>
                  <TableHead className="text-right">{t.standings.colPoints}</TableHead>
                  <TableHead>{t.standings.colStatus}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {seasonStandings.standings.map((row) => (
                  <TableRow key={row.application_id}>
                    <TableCell className="font-mono font-bold text-foreground tabular-nums">
                      #{row.place}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">
                      {row.participant_name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.team_name || t.standings.personalEntry}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-brand tabular-nums">
                      {row.score}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {row.tie_note ? (
                        <span className="font-semibold text-brand">{row.tie_note}</span>
                      ) : (
                        `${t.standings.rulePrefix}${row.rule_version}`
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        ) : !stageStandings.published ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            {t.standings.stageUnpublished}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">{t.standings.colPlace}</TableHead>
                <TableHead>{t.standings.colParticipant}</TableHead>
                <TableHead>{t.standings.colTeam}</TableHead>
                <TableHead className="text-right">
                  {t.standings.colValue} ({getMetricLabel(stageStandings.stage?.metric_type || 'points')})
                </TableHead>
                <TableHead>{t.standings.colNote}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stageStandings.standings.map((row) => {
                const participated = row.judge_entries_count > 0 || row.manual_adjusted;
                return (
                  <TableRow key={row.application_id}>
                    <TableCell className="font-mono font-bold text-foreground tabular-nums">
                      {participated ? `#${row.place}` : '—'}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">
                      {row.participant_name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.team_name || t.standings.personalEntry}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-brand tabular-nums">
                      {participated ? row.score : t.standings.skipped}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {row.is_tie && (
                        <span className="font-semibold text-brand mr-2">{t.standings.tie}</span>
                      )}
                      {row.manual_adjusted && (
                        <span className="font-semibold text-foreground mr-2">
                          {t.standings.adjusted}
                        </span>
                      )}
                      {row.note || ''}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
};
