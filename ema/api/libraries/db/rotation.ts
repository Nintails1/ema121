import { db, dbHasTable } from './init';
import { getRotationListDB, getDutyByIdDB } from './duties';

/**
 * Rotation algorithm helpers and utilities for computing duties by date.
 *
 * Compute rotation-based duty assignments for centuries.
 *
 * @packageDocumentation
 */
/**
 * Compute rotation-based duty assignment for a century on a UTC midnight dayStart.
 * The rotation algorithm maps rotation indices to centuries so that each duty
 * is assigned to a single century per day.
 * @param dayStart - UTC midnight Date representing the day to compute for.
 * @param centuryId - Century id (e.g., "c-1").
 * @returns Object with `date`, `centuryId`, `method`='rotation' and `duty` (or null).
 */
export function computeRotationDutyForCentury(dayStart: Date, centuryId: string): { date: string, centuryId: string, method: string, duty: any | null } {
  if (!db) return { date: dayStart.toISOString().slice(0,10), centuryId, method: 'rotation', duty: null };
  try {
    const dayStartYMD = dayStart.toISOString().slice(0,10);

    const rotation = getRotationListDB();
    if (!rotation || rotation.length === 0) return { date: dayStartYMD, centuryId, method: 'rotation', duty: null };

    const epoch = new Date(Date.UTC(2024,0,1));
    const daysSinceEpoch = Math.floor((dayStart.getTime() - epoch.getTime()) / (24*60*60*1000));

    const cntRow = db.prepare('SELECT COUNT(*) as c FROM centuries').get() as { c: number } | undefined;
    const numCenturies = (cntRow && typeof cntRow.c === 'number') ? cntRow.c : 0;

    let centuryIndex = 0;
    const m = /c-(\d+)/.exec(centuryId);
    if (m) centuryIndex = Math.max(0, parseInt(m[1], 10) - 1);

    if (numCenturies <= 0) {
      return { date: dayStartYMD, centuryId, method: 'rotation', duty: null };
    }

    const dayAssignedCenturyIndex = (daysSinceEpoch % numCenturies);
    const delta = ((centuryIndex - dayAssignedCenturyIndex) % numCenturies + numCenturies) % numCenturies;

    if (delta >= rotation.length) {
      return { date: dayStartYMD, centuryId, method: 'rotation', duty: null };
    }

    const dutyTypeId = rotation[delta];
    const dutyType = getDutyByIdDB(dutyTypeId) as any || null;

    return { date: dayStartYMD, centuryId, method: 'rotation', duty: dutyType };
  } catch (e) {
    console.warn('computeRotationDutyForCentury failed', e);
  }
  return { date: (new Date()).toISOString().slice(0,10), centuryId, method: 'rotation', duty: null };
}

/**
 * Determine duty for a century on a specific date. Uses rotation algorithm.
 * @param centuryId - Century id to compute duty for.
 * @param dateStr - Optional date string (YYYY-MM-DD). Defaults to today.
 * @returns Duty assignment object or null when DB unavailable.
 */
export function getDutyForCenturyOnDateDB(centuryId: string, dateStr?: string): { date: string, centuryId: string, method: string, duty: any | null } | null {
  if (!db) return null;
  try {
    const date = dateStr ? new Date(dateStr) : new Date();
    const dayStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

    return computeRotationDutyForCentury(dayStart, centuryId);
  } catch (e) {
    console.warn('getDutyForCenturyOnDateDB failed', e);
  }
  return null;
}

/**
 * Get duties assigned to centuries for a specific date using the rotation algorithm.
 * @param dateStr - Optional date string (YYYY-MM-DD). Defaults to today.
 * @returns Array mapping dutyId -> { duty, centuryId, centuryName, date } or null when DB unavailable.
 */
export function getDutiesForDateDB(dateStr?: string): any[] | null {
  if (!db) return null;
  try {
    if (!dbHasTable('centuries')) return null;
    const date = dateStr ? new Date(dateStr) : new Date();
    const dayStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const dayStartYMD = dayStart.toISOString().slice(0,10);
    const centuries = db.prepare('SELECT id,name FROM centuries ORDER BY id ASC').all() as { id: string, name: string }[];

    const dutyMap: Record<string, { duty: any | null, centuryId: string, centuryName: string, date: string }> = {};
    for (const c of centuries) {
      const rot = computeRotationDutyForCentury(dayStart, c.id);
      if (rot && rot.duty && rot.duty.id) {
        const did = rot.duty.id;
        if (!dutyMap[did]) {
          dutyMap[did] = { duty: rot.duty, centuryId: c.id, centuryName: c.name, date: dayStartYMD };
        }
      }
    }

    const out = Object.keys(dutyMap).map(did => ({ dutyId: did, duty: dutyMap[did].duty, centuryId: dutyMap[did].centuryId, centuryName: dutyMap[did].centuryName, date: dutyMap[did].date }));
    return out;
  } catch (e) { console.warn('getDutiesForDateDB failed', e); }
  return null;
}

/**
 * Find the next date (after `fromDateStr` or today) within `maxDays` where the
 * given century has a duty by rotation but no assignment with an assignee.
 * @param centuryId - Century id to search for.
 * @param fromDateStr - Optional start date (YYYY-MM-DD). If omitted, uses today.
 * @param maxDays - Maximum days to search (default 365).
 * @returns Date string YYYY-MM-DD when unassigned duty is found, or null if none within limit.
 */
export function getNextUnassignedDateDB(centuryId: string, fromDateStr?: string, maxDays: number = 365): string | null {
  if (!db) return null;
  try {
    if (!dbHasTable('centuries')) return null;
    const c = db.prepare('SELECT id FROM centuries WHERE id = ?').get(centuryId);
    if (!c) return null;

    const fromDate = fromDateStr ? new Date(fromDateStr + 'T00:00:00') : new Date();
    const today = new Date();
    const normalizeToUTCDate = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const startDate = new Date(Math.max(normalizeToUTCDate(fromDate), normalizeToUTCDate(today)));
    startDate.setDate(startDate.getDate() + 1);

    const limit = Math.max(1, Math.min(maxDays, 3650));

    for (let i = 0; i < limit; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const dayStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      const dayStr = dayStart.toISOString().slice(0,10);

      const rot = computeRotationDutyForCentury(dayStart, centuryId);
      if (!rot || !rot.duty) continue;

      const row = db.prepare(`SELECT 1 FROM assignments WHERE centuryId = ? AND dutyId IS NOT NULL AND (userId IS NOT NULL OR contuberniumId IS NOT NULL OR centuryId IS NOT NULL OR cohortId IS NOT NULL) AND date = ? LIMIT 1`).get(centuryId, dayStr);
      if (!row) return dayStr;
    }
  } catch (e) { console.warn('getNextUnassignedDateDB failed', e); }
  return null;
}
