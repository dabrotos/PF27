import {dbAll, dbGet} from './db.ts';

export interface StageRow {
  id: number;
  event_id: number;
  stage_order: number;
  title: string;
  metric_type: 'db' | 'points' | 'time' | 'vote';
  judges_count: number;
  status: 'pending' | 'active' | 'published';
  published_at: string | null;
}

export interface StandingEntry {
  application_id: number;
  user_id: number;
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

export interface SeasonRuleDefinition {
  mode: 'sum' | 'average' | 'best_n' | 'drop_worst' | 'formula';
  bestN?: number;
  participationBonus?: number;
  allStagesBonus?: number;
  formula?: string;
}

export async function calculateStageStandings(stageId: number): Promise<{
  stage: StageRow;
  standings: StandingEntry[];
}> {
  const stage = await dbGet<StageRow>(`SELECT * FROM stages WHERE id = ?`, stageId);

  if (!stage) {
    throw new Error('STAGE_NOT_FOUND');
  }

  const [apps, resultRows, adjRows] = await Promise.all([
    dbAll<{
      application_id: number;
      user_id: number;
      participant_name: string;
      team_name: string | null;
    }>(
      `SELECT a.id AS application_id, a.user_id, u.full_name AS participant_name, a.team_name
       FROM applications a
       JOIN users u ON u.id = a.user_id
       WHERE a.event_id = ? AND a.status = 'accepted'
       ORDER BY a.id ASC`,
      stage.event_id,
    ),
    dbAll<{application_id: number; metric_value: number; note: string | null}>(
      `SELECT application_id, metric_value, note FROM results WHERE stage_id = ?`,
      stageId,
    ),
    dbAll<{
      application_id: number;
      adjusted_score: number | null;
      manual_place: number | null;
      note: string | null;
    }>(
      `SELECT application_id, adjusted_score, manual_place, note
       FROM stage_adjustments WHERE stage_id = ?`,
      stageId,
    ),
  ]);

  const adjByApp = new Map(adjRows.map((a) => [a.application_id, a]));
  const resultsByApp = new Map<number, number[]>();
  const noteByApp = new Map<number, string | null>();

  for (const r of resultRows) {
    const arr = resultsByApp.get(r.application_id) ?? [];
    arr.push(Number(r.metric_value));
    resultsByApp.set(r.application_id, arr);
    if (r.note) noteByApp.set(r.application_id, r.note);
  }

  const entries: StandingEntry[] = [];

  for (const app of apps) {
    const vals = resultsByApp.get(app.application_id) ?? [];
    const adj = adjByApp.get(app.application_id);

    if (vals.length === 0 && !adj) {
      entries.push({
        application_id: app.application_id,
        user_id: app.user_id,
        participant_name: app.participant_name,
        team_name: app.team_name,
        raw_metric: null,
        score: 0,
        place: 0,
        is_tie: false,
        manual_adjusted: false,
        judge_entries_count: 0,
        note: 'Этап пропущен',
      });
      continue;
    }

    let rawMetric = 0;
    if (vals.length > 0) {
      if (stage.metric_type === 'db') {
        rawMetric = Math.max(...vals);
      } else {
        rawMetric = vals.reduce((acc, v) => acc + v, 0) / vals.length;
      }
      rawMetric = Number(rawMetric.toFixed(2));
    }

    const effectiveScore =
      adj && adj.adjusted_score !== null ? Number(adj.adjusted_score) : rawMetric;

    entries.push({
      application_id: app.application_id,
      user_id: app.user_id,
      participant_name: app.participant_name,
      team_name: app.team_name,
      raw_metric: vals.length > 0 ? rawMetric : null,
      score: Number(effectiveScore.toFixed(2)),
      place: adj?.manual_place ?? 0,
      is_tie: false,
      manual_adjusted: Boolean(adj),
      judge_entries_count: vals.length,
      note: adj?.note ?? noteByApp.get(app.application_id) ?? null,
    });
  }

  const participated = entries.filter((e) => e.judge_entries_count > 0 || e.manual_adjusted);
  const skipped = entries.filter((e) => e.judge_entries_count === 0 && !e.manual_adjusted);

  participated.sort((a, b) => {
    if (a.place > 0 && b.place > 0 && a.place !== b.place) {
      return a.place - b.place;
    }
    if (stage.metric_type === 'time') {
      return a.score - b.score;
    }
    return b.score - a.score;
  });

  for (let i = 0; i < participated.length; i++) {
    const curr = participated[i];
    if (curr.manual_adjusted && curr.place > 0) continue;
    if (i > 0 && Math.abs(participated[i - 1].score - curr.score) < 0.0001) {
      curr.place = participated[i - 1].place;
      curr.is_tie = true;
      participated[i - 1].is_tie = true;
    } else {
      curr.place = i + 1;
    }
  }

  for (const s of skipped) {
    s.place = participated.length + 1;
  }

  return {
    stage,
    standings: [...participated, ...skipped],
  };
}

function evaluateSafeFormula(
  formula: string,
  vars: Record<string, number>,
): number {
  const sanitized = formula.replace(/\s+/g, '');
  if (!/^[a-zA-Z0-9_+\-*/().]+$/.test(sanitized)) {
    throw new Error('Недопустимые символы в формуле');
  }

  const tokens: string[] = [];
  let i = 0;
  while (i < sanitized.length) {
    const ch = sanitized[i];
    if ('+-*/()'.includes(ch)) {
      tokens.push(ch);
      i++;
    } else if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < sanitized.length && /[0-9.]/.test(sanitized[i])) {
        numStr += sanitized[i++];
      }
      tokens.push(numStr);
    } else if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < sanitized.length && /[a-zA-Z0-9_]/.test(sanitized[i])) {
        ident += sanitized[i++];
      }
      tokens.push(ident);
    } else {
      throw new Error('Ошибка синтаксиса формулы');
    }
  }

  let pos = 0;
  function peek() {
    return tokens[pos];
  }
  function consume() {
    return tokens[pos++];
  }

  function parseExpression(): number {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parseFactor();
      if (op === '/') {
        val = right === 0 ? 0 : val / right;
      } else {
        val = val * right;
      }
    }
    return val;
  }

  function parseFactor(): number {
    const tok = peek();
    if (tok === '-') {
      consume();
      return -parseFactor();
    }
    if (tok === '(') {
      consume();
      const val = parseExpression();
      if (consume() !== ')') throw new Error('Ожидалась закрывающая скобка');
      return val;
    }
    if (!tok) throw new Error('Неожиданный конец формулы');
    consume();
    if (/^[0-9.]+$/.test(tok)) {
      const n = Number(tok);
      if (Number.isNaN(n)) throw new Error('Некорректное число');
      return n;
    }
    return vars[tok] ?? 0;
  }

  const result = parseExpression();
  if (pos !== tokens.length) {
    throw new Error('Лишние токены в формуле');
  }
  return Number.isFinite(result) ? Number(result.toFixed(2)) : 0;
}

function placeToPoints(place: number, totalParticipants: number): number {
  const f1Table = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
  if (place <= 0 || place > totalParticipants) return 0;
  return f1Table[place - 1] ?? Math.max(1, 11 - place);
}

export async function calculateSeasonStandings(
  eventId: number,
  overrideRule?: SeasonRuleDefinition,
) {
  const [stages, activeRuleRow, apps] = await Promise.all([
    dbAll<StageRow>(
      `SELECT * FROM stages WHERE event_id = ? ORDER BY stage_order ASC`,
      eventId,
    ),
    dbGet<{id: number; name: string; rule_definition: string; version: number}>(
      `SELECT * FROM season_rules
       WHERE event_id = ? AND active = 1
       ORDER BY version DESC LIMIT 1`,
      eventId,
    ),
    dbAll<{
      application_id: number;
      user_id: number;
      participant_name: string;
      team_name: string | null;
    }>(
      `SELECT a.id AS application_id, a.user_id, u.full_name AS participant_name, a.team_name
       FROM applications a
       JOIN users u ON u.id = a.user_id
       WHERE a.event_id = ? AND a.status = 'accepted'`,
      eventId,
    ),
  ]);

  let ruleDef: SeasonRuleDefinition = {
    mode: 'sum',
    participationBonus: 0,
    allStagesBonus: 5,
  };

  if (overrideRule) {
    ruleDef = overrideRule;
  } else if (activeRuleRow) {
    try {
      ruleDef = JSON.parse(activeRuleRow.rule_definition) as SeasonRuleDefinition;
    } catch {
      // keep default
    }
  }

  const stageResultsMap = new Map<number, Map<number, StandingEntry>>();
  for (const st of stages) {
    const {standings} = await calculateStageStandings(st.id);
    stageResultsMap.set(
      st.id,
      new Map(standings.map((s) => [s.application_id, s])),
    );
  }

  const seasonRows = apps.map((app) => {
    const stagePoints: number[] = [];
    const stageVars: Record<string, number> = {};
    let participatedCount = 0;

    stages.forEach((st, idx) => {
      const entry = stageResultsMap.get(st.id)?.get(app.application_id);
      const participated =
        entry && (entry.judge_entries_count > 0 || entry.manual_adjusted);
      let pts = 0;
      if (participated && entry) {
        participatedCount++;
        const activeCount = Array.from(
          stageResultsMap.get(st.id)?.values() ?? [],
        ).filter((x) => x.judge_entries_count > 0 || x.manual_adjusted).length;
        pts =
          stages.length === 1
            ? entry.score
            : placeToPoints(entry.place, activeCount);
      }
      stagePoints.push(pts);
      stageVars[`s${idx + 1}`] = pts;
    });

    const sumVal = stagePoints.reduce((a, b) => a + b, 0);
    const avgVal = participatedCount > 0 ? sumVal / participatedCount : 0;
    const sortedDesc = [...stagePoints].sort((a, b) => b - a);
    const bestN = Math.max(1, ruleDef.bestN ?? stages.length);
    const bestNVal = sortedDesc.slice(0, bestN).reduce((a, b) => a + b, 0);
    const dropWorstVal =
      stagePoints.length > 1
        ? sortedDesc.slice(0, stagePoints.length - 1).reduce((a, b) => a + b, 0)
        : sumVal;

    const bonus =
      participatedCount * (ruleDef.participationBonus ?? 0) +
      (stages.length > 0 && participatedCount === stages.length
        ? (ruleDef.allStagesBonus ?? 0)
        : 0);

    stageVars.sum = sumVal;
    stageVars.avg = Number(avgVal.toFixed(2));
    stageVars.best_n = bestNVal;
    stageVars.drop_worst = dropWorstVal;
    stageVars.count = participatedCount;
    stageVars.bonus = bonus;

    let finalScore = 0;
    if (ruleDef.mode === 'formula' && ruleDef.formula) {
      finalScore = evaluateSafeFormula(ruleDef.formula, stageVars);
    } else if (ruleDef.mode === 'average') {
      finalScore = avgVal + bonus;
    } else if (ruleDef.mode === 'best_n') {
      finalScore = bestNVal + bonus;
    } else if (ruleDef.mode === 'drop_worst') {
      finalScore = dropWorstVal + bonus;
    } else {
      finalScore = sumVal + bonus;
    }

    return {
      application_id: app.application_id,
      user_id: app.user_id,
      participant_name: app.participant_name,
      team_name: app.team_name,
      stage_points: stagePoints,
      participated_count: participatedCount,
      score: Number(finalScore.toFixed(2)),
      place: 0,
      is_tie: false,
    };
  });

  const singleTime = stages.length === 1 && stages[0].metric_type === 'time';

  seasonRows.sort((a, b) => {
    if (a.participated_count === 0 && b.participated_count > 0) return 1;
    if (b.participated_count === 0 && a.participated_count > 0) return -1;
    return singleTime ? a.score - b.score : b.score - a.score;
  });

  for (let i = 0; i < seasonRows.length; i++) {
    if (i > 0 && Math.abs(seasonRows[i - 1].score - seasonRows[i].score) < 0.0001) {
      seasonRows[i].place = seasonRows[i - 1].place;
      seasonRows[i].is_tie = true;
      seasonRows[i - 1].is_tie = true;
    } else {
      seasonRows[i].place = i + 1;
    }
  }

  return {
    ruleVersion: activeRuleRow?.version ?? 1,
    ruleName: activeRuleRow?.name ?? 'Базовый расчёт сезона',
    ruleDef,
    stages,
    standings: seasonRows,
  };
}
