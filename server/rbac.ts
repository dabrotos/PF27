import {dbAll, dbGet} from './db.ts';

export type StaffRoleCode = 'event_admin' | 'judge' | 'observer';

export interface EffectiveEventAccess {
  isOwner: boolean;
  staffRoles: StaffRoleCode[];
  canManageEvent: boolean;
  canJudge: boolean;
  canObserve: boolean;
  canViewAnalytics: boolean;
  canViewAudit: boolean;
  canParticipate: boolean;
  staffConflictBlocked: boolean;
}

export async function isPortalOwner(userId: number): Promise<boolean> {
  const row = await dbGet<{id?: number}>(
    `SELECT 1 AS id FROM user_roles
     WHERE user_id = ? AND role_code = 'owner' AND scope = 'global'
     LIMIT 1`,
    userId,
  );
  return Boolean(row);
}

export async function getEventStaffRoles(
  userId: number,
  eventId: number,
): Promise<StaffRoleCode[]> {
  const rows = await dbAll<{role_code: StaffRoleCode}>(
    `SELECT role_code FROM user_roles
     WHERE user_id = ? AND scope = 'event' AND event_id = ?
       AND role_code IN ('event_admin', 'judge', 'observer')`,
    userId,
    eventId,
  );
  return rows.map((r) => r.role_code);
}

export async function getGlobalStaffRoles(userId: number): Promise<string[]> {
  const rows = await dbAll<{role_code: string}>(
    `SELECT role_code FROM user_roles
     WHERE user_id = ? AND scope = 'global'
       AND role_code IN ('event_admin', 'organizer', 'judge', 'observer')`,
    userId,
  );
  return rows.map((r) => r.role_code);
}

export async function getEffectiveEventAccess(
  userId: number | undefined,
  eventId: number,
): Promise<EffectiveEventAccess> {
  const event = await dbGet<{allow_staff_participation: number; owner_id: number}>(
    `SELECT allow_staff_participation, owner_id FROM events WHERE id = ?`,
    eventId,
  );

  if (!userId) {
    return {
      isOwner: false,
      staffRoles: [],
      canManageEvent: false,
      canJudge: false,
      canObserve: false,
      canViewAnalytics: false,
      canViewAudit: false,
      canParticipate: true,
      staffConflictBlocked: false,
    };
  }

  const [owner, eventStaffRoles, globalStaffRoles] = await Promise.all([
    isPortalOwner(userId),
    getEventStaffRoles(userId, eventId),
    getGlobalStaffRoles(userId),
  ]);
  const isCreator = Boolean(event && event.owner_id === userId);
  const isEventAdmin =
    eventStaffRoles.includes('event_admin') ||
    globalStaffRoles.includes('event_admin') ||
    isCreator;
  const isJudge = eventStaffRoles.includes('judge') || globalStaffRoles.includes('judge');
  const isObserver =
    eventStaffRoles.includes('observer') || globalStaffRoles.includes('observer');

  const mergedRoles = Array.from(
    new Set([
      ...eventStaffRoles,
      ...(globalStaffRoles.filter((r): r is StaffRoleCode =>
        r === 'event_admin' || r === 'judge' || r === 'observer',
      )),
    ]),
  );

  const hasEventStaffRole = eventStaffRoles.length > 0;
  const allowStaffParticipation = Boolean(event?.allow_staff_participation);
  const staffConflictBlocked = hasEventStaffRole && !allowStaffParticipation;

  return {
    isOwner: owner,
    staffRoles: mergedRoles,
    canManageEvent: owner || isEventAdmin,
    canJudge: owner || isEventAdmin || isJudge,
    canObserve: owner || isEventAdmin || isJudge || isObserver,
    canViewAnalytics: owner || isEventAdmin,
    canViewAudit: owner || isEventAdmin,
    canParticipate: !staffConflictBlocked,
    staffConflictBlocked,
  };
}

export async function getAllUserRolesWithScope(userId: number) {
  const [globalRows, eventStaffRows, participationRows] = await Promise.all([
    dbAll<{role_code: string; scope: string; name_ru: string}>(
      `SELECT ur.role_code, ur.scope, r.name_ru
       FROM user_roles ur
       JOIN roles r ON r.code = ur.role_code
       WHERE ur.user_id = ? AND ur.scope = 'global'`,
      userId,
    ),
    dbAll<{
      role_code: string;
      scope: string;
      event_id: number;
      event_title: string;
      event_status: string;
      name_ru: string;
    }>(
      `SELECT ur.role_code, ur.scope, ur.event_id, e.title AS event_title,
              e.status AS event_status, r.name_ru
       FROM user_roles ur
       JOIN roles r ON r.code = ur.role_code
       JOIN events e ON e.id = ur.event_id
       WHERE ur.user_id = ? AND ur.scope = 'event'
       ORDER BY e.start_date DESC`,
      userId,
    ),
    dbAll<{
      application_id: number;
      event_id: number;
      application_status: string;
      team_name: string | null;
      is_captain: number;
      event_title: string;
      team_id: number | null;
      captain_user_id: number | null;
    }>(
      `SELECT a.id AS application_id, a.event_id, a.status AS application_status,
              a.team_name, a.is_captain, e.title AS event_title,
              t.id AS team_id, t.captain_user_id
       FROM applications a
       JOIN events e ON e.id = a.event_id
       LEFT JOIN teams t ON t.event_id = a.event_id AND LOWER(t.name) = LOWER(a.team_name)
       WHERE a.user_id = ?
       ORDER BY a.created_at DESC`,
      userId,
    ),
  ]);

  return {
    globalRoles: globalRows,
    eventRoles: eventStaffRows,
    participationRoles: participationRows.map((p) => ({
      event_id: p.event_id,
      event_title: p.event_title,
      application_id: p.application_id,
      application_status: p.application_status,
      team_name: p.team_name,
      is_captain:
        Boolean(p.is_captain) || (p.captain_user_id !== null && p.captain_user_id === userId),
      role_code:
        Boolean(p.is_captain) || (p.captain_user_id !== null && p.captain_user_id === userId)
          ? 'captain'
          : 'participant',
      name_ru:
        Boolean(p.is_captain) || (p.captain_user_id !== null && p.captain_user_id === userId)
          ? 'Капитан команды'
          : 'Участник мероприятия',
    })),
  };
}
