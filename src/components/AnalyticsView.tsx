import {Download, FileSpreadsheet, FileText} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {useLanguage} from '../i18n/LanguageContext';
import {apiRequest} from '../lib/api';
import type {AuthUser} from '../types';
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

interface AnalyticsPayload {
  scope: 'owner' | 'organizer';
  events: Array<{id: number; title: string; city_name: string}>;
  summary: {
    totalEvents: number;
    totalApplications: number;
    acceptedApplications: number;
    rejectedApplications: number;
    draftApplications: number;
    conversionRate: number;
    totalTeams: number;
  };
  byCity: Array<{name: string; name_en?: string; count: number}>;
  byFormat: Array<{format: string; count: number}>;
  timeline: Array<{date: string; count: number}>;
  eventsBreakdown: Array<{
    id: number;
    title: string;
    format: string;
    city: string;
    city_en?: string;
    total: number;
    accepted: number;
    rejected: number;
    pending: number;
  }>;
}

export const AnalyticsView: React.FC<{
  user: AuthUser | null;
  isDark?: boolean;
  onOpenAuth: () => void;
}> = ({user, isDark = true, onOpenAuth}) => {
  const {t, lang, getFormatLabel, getCityName} = useLanguage();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const q = selectedEventId ? `?event_id=${selectedEventId}` : '';
    apiRequest<AnalyticsPayload>(`/analytics/events${q}`)
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, selectedEventId]);

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">{t.analytics.guestTitle}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.analytics.guestDesc}</p>
        <Button type="button" size="lg" onClick={onOpenAuth} className="mt-5">
          {t.analytics.loginBtn}
        </Button>
      </Card>
    );
  }

  const handleExport = async (fmt: 'xlsx' | 'csv' | 'pdf') => {
    if (!data) return;
    const {exportToCsv, exportToExcel, exportToPdf} = await import('../lib/exportUtils');
    const headers =
      lang === 'en'
        ? ['Event', 'Format', 'City', 'Total', 'Accepted', 'Rejected', 'Pending']
        : ['Мероприятие', 'Формат', 'Город', 'Всего заявок', 'Принято', 'Отклонено', 'На рассмотрении'];
    const rows = data.eventsBreakdown.map((e) => [
      e.title,
      getFormatLabel(e.format),
      getCityName({name_ru: e.city, name_en: e.city_en}),
      e.total,
      e.accepted,
      e.rejected,
      e.pending,
    ]);
    const scopeLabel =
      data.scope === 'owner'
        ? lang === 'en'
          ? 'All_events'
          : 'Все_мероприятия'
        : lang === 'en'
          ? 'My_events'
          : 'Мои_мероприятия';
    const prefix = lang === 'en' ? 'Analytics' : 'Аналитика';
    if (fmt === 'xlsx') exportToExcel(`${prefix}_${scopeLabel}`, t.nav.analytics, headers, rows);
    else if (fmt === 'csv') exportToCsv(`${prefix}_${scopeLabel}`, headers, rows);
    else
      exportToPdf(
        `${prefix}_${scopeLabel}`,
        t.analytics.title,
        data.scope === 'owner' ? t.analytics.scopeOwner : t.analytics.scopeOrg,
        headers,
        rows,
      );
  };

  const gridStroke = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20,21,23,0.12)';
  const tickColor = isDark ? '#A0A7B1' : '#4B515A';
  const tooltipStyle = {
    backgroundColor: isDark ? 'rgba(18, 19, 22, 0.9)' : 'rgba(245, 246, 248, 0.94)',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(20, 21, 23, 0.14)',
    color: isDark ? '#F1F3F5' : '#141517',
    borderRadius: '16px',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="font-mono text-xs font-semibold text-brand">
            {data?.scope === 'owner' ? t.analytics.scopeOwner : t.analytics.scopeOrg}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {t.analytics.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {data && data.events.length > 0 && (
            <Select
              aria-label={t.analytics.filterAria}
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full sm:w-auto sm:max-w-xs min-w-0 min-h-[36px] text-xs font-medium"
            >
              <option value="">{t.analytics.allEvents}</option>
              {data.events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </Select>
          )}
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
      </div>

      {loading || !data ? (
        <div className="p-8 text-sm text-muted-foreground">{t.analytics.loading}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {code: '01', label: t.analytics.kpiEvents, val: data.summary.totalEvents, highlight: false},
              {code: '02', label: t.analytics.kpiApps, val: data.summary.totalApplications, highlight: false},
              {code: '03', label: t.analytics.kpiAccepted, val: data.summary.acceptedApplications, highlight: false},
              {code: '04', label: t.analytics.kpiConv, val: `${data.summary.conversionRate}%`, highlight: true},
              {code: '05', label: t.analytics.kpiTeams, val: data.summary.totalTeams, highlight: false},
            ].map((kpi, idx) => (
              <Card
                key={kpi.code}
                variant={kpi.highlight ? 'matte' : 'default'}
                interactive
                className="p-4 flex flex-col justify-between animate-ios-card"
                style={{animationDelay: `${idx * 35}ms`}}
              >
                <div className="font-mono text-[11px] text-muted-foreground">
                  {kpi.code} · {kpi.label}
                </div>
                <div
                  className={`mt-2 font-display text-2xl font-extrabold tabular-nums ${
                    kpi.highlight ? 'text-brand' : 'text-foreground'
                  }`}
                >
                  {kpi.val}
                </div>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card interactive className="p-5 sm:p-6">
              <h2 className="font-display text-sm font-bold text-foreground mb-4">
                {t.analytics.byCityTitle}
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.byCity.map((c) => ({
                      name: getCityName({name_ru: c.name, name_en: c.name_en}),
                      count: c.count,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="name" tick={{fontSize: 12, fill: tickColor}} />
                    <YAxis allowDecimals={false} tick={{fontSize: 12, fill: tickColor}} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="count"
                      name={t.analytics.chartSeries}
                      fill="#FF5F00"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card interactive className="p-5 sm:p-6">
              <h2 className="font-display text-sm font-bold text-foreground mb-4">
                {t.analytics.byFormatTitle}
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.byFormat.map((f) => ({
                      name: getFormatLabel(f.format),
                      count: f.count,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="name" tick={{fontSize: 11, fill: tickColor}} />
                    <YAxis allowDecimals={false} tick={{fontSize: 12, fill: tickColor}} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="count"
                      name={t.analytics.chartSeries}
                      fill={isDark ? '#686E75' : '#141517'}
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.analytics.colEvent}</TableHead>
                  <TableHead>{t.analytics.colCity}</TableHead>
                  <TableHead className="text-right">{t.analytics.colTotal}</TableHead>
                  <TableHead className="text-right">{t.analytics.colAccepted}</TableHead>
                  <TableHead className="text-right">{t.analytics.colRejected}</TableHead>
                  <TableHead className="text-right">{t.analytics.colPending}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.eventsBreakdown.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell className="font-semibold text-foreground">{ev.title}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {getCityName({name_ru: ev.city, name_en: ev.city_en})}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-foreground">
                      {ev.total}
                    </TableCell>
                    <TableCell className="text-right font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {ev.accepted}
                    </TableCell>
                    <TableCell className="text-right font-mono text-red-700 dark:text-red-400 tabular-nums">
                      {ev.rejected}
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground tabular-nums">
                      {ev.pending}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
};
