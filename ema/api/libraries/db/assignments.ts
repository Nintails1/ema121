/**
 * Database helpers for assignments.
 *
 * @packageDocumentation
 */

import { db, dbHasTable } from './init';

/**
 * Get assignments for a contubernium.
 * @param contId - Contubernium id to fetch assignments for.
 * @returns Array of assignment rows ordered by date/watch, or null when DB unavailable.
 */
export function getAssignmentsByContuberniumDB(contId: string): any[] | null {
  if (!db) return null;
  try {
    if (!dbHasTable('assignments')) return null;
    const rows = db.prepare('SELECT * FROM assignments WHERE contuberniumId = ? ORDER BY date ASC, watchId ASC').all(contId);
    return Array.isArray(rows) ? rows : [];
  } catch (e) { console.warn('getAssignmentsByContuberniumDB failed', e); }
  return null;
}

/**
 * Get assignments for a user by resolving their contubernium.
 * @param userId - User id to resolve and fetch assignments for.
 * @returns Array of assignments for the user's contubernium, or null when DB unavailable.
 */
export function getAssignmentsByUserIdDB(userId: string): any[] | null {
  if (!db) return null;
  try {
    if (!dbHasTable('users')) return null;
    const u = db.prepare('SELECT contuberniumId FROM users WHERE id = ?').get(userId) as { contuberniumId?: string } | undefined;
    if (!u || !u.contuberniumId) return [];
    return getAssignmentsByContuberniumDB(u.contuberniumId);
  } catch (e) { console.warn('getAssignmentsByUserIdDB failed', e); }
  return null;
}

/**
 * Get assignments relevant to a user (targets the user, their contubernium, century or cohort).
 * @param userId - User id to fetch assignments for.
 * @param fromDate - Optional start date (YYYY-MM-DD) for the window. If omitted, window starts from today.
 * @param days - Number of days in the window (default 31).
 * @returns Array of assignments for the computed window, or null when DB unavailable.
 */
export function getAssignmentsForUserDB(userId: string, fromDate?: string, days = 31): any[] | null {
  if (!db) return null;
  try {
    if (!dbHasTable('users')) return null;

    const u = db.prepare('SELECT contuberniumId, centuryId FROM users WHERE id = ?').get(userId) as { contuberniumId?: string, centuryId?: string } | undefined;
    const cont = u && u.contuberniumId ? u.contuberniumId : null;
    const cent = u && u.centuryId ? u.centuryId : null;
    let cohortId: string | null = null;
    try {
      if (cent && dbHasTable('centuries')) {
        const crow = db.prepare('SELECT cohortId FROM centuries WHERE id = ?').get(cent) as any | undefined;
        if (crow && crow.cohortId) cohortId = crow.cohortId;
      }
    } catch (_e) { /* ignore */ }

    if (!dbHasTable('assignments')) return null;

    if (fromDate) {
      const sql = `SELECT * FROM assignments WHERE date >= date(?) AND date <= date(?, '+${days - 1} day') AND (
          userId = ? OR contuberniumId = ? OR centuryId = ? OR cohortId = ?
        ) ORDER BY date ASC, watchId ASC`;
      const rows = db.prepare(sql).all(fromDate, fromDate, userId, cont, cent, cohortId);
      return Array.isArray(rows) ? rows : [];
    }

    const sql = `SELECT * FROM assignments WHERE date >= date('now') AND date <= date('now','+${days - 1} day') AND (
        userId = ? OR contuberniumId = ? OR centuryId = ? OR cohortId = ?
      ) ORDER BY date ASC, watchId ASC`;
    const rows = db.prepare(sql).all(userId, cont, cent, cohortId);
    return Array.isArray(rows) ? rows : [];

  } catch (e) { console.warn('getAssignmentsForUserDB failed', e); }
  return null;
}

/**
 * Retrieve assignments for a century on a specific date.
 * @param centuryId - Century id to fetch assignments for.
 * @param dateStr - Date string in YYYY-MM-DD format.
 * @param includeCohortMembers - Include assignments for other centuries in the same cohort when true.
 * @returns Array of assignment rows or null when DB unavailable.
 */
export function getAssignmentsForCenturyOnDateDB(centuryId: string, dateStr: string | undefined, includeCohortMembers: boolean): any[] | null {
  if (!db) return null;
  try {
    if (!dbHasTable('assignments')) return null;
    const c = db.prepare('SELECT id,cohortId FROM centuries WHERE id = ?').get(centuryId) as any | undefined;
    if (!c) return [];
    let sql = `SELECT a.*, 
                COALESCE(a.centuryId, (SELECT centuryId FROM contubernia WHERE id = a.contuberniumId), (SELECT centuryId FROM users WHERE id = a.userId)) AS originCenturyId
                FROM assignments a
                WHERE a.date = ? AND (
                    a.centuryId = ?
                    OR (a.contuberniumId IS NOT NULL AND a.contuberniumId IN (SELECT id FROM contubernia WHERE centuryId = ?))
                    OR (a.userId IS NOT NULL AND a.userId IN (SELECT id FROM users WHERE centuryId = ?))
                    OR (a.cohortId IS NOT NULL AND a.cohortId = ?)
                )`;

    const params: any[] = [dateStr, centuryId, centuryId, centuryId, c.cohortId];

    if (includeCohortMembers && c.cohortId) {
      sql = `SELECT a.*, 
                COALESCE(a.centuryId, (SELECT centuryId FROM contubernia WHERE id = a.contuberniumId), (SELECT centuryId FROM users WHERE id = a.userId)) AS originCenturyId
            FROM assignments a
            WHERE a.date = ? AND (
                a.centuryId = ?
                OR (a.contuberniumId IS NOT NULL AND a.contuberniumId IN (SELECT id FROM contubernia WHERE centuryId = ?))
                OR (a.userId IS NOT NULL AND a.userId IN (SELECT id FROM users WHERE centuryId = ?))
                OR (a.cohortId IS NOT NULL AND a.cohortId = ?)
                OR (a.centuryId IN (SELECT id FROM centuries WHERE cohortId = ?))
                OR (a.contuberniumId IS NOT NULL AND a.contuberniumId IN (SELECT id FROM contubernia WHERE centuryId IN (SELECT id FROM centuries WHERE cohortId = ?)))
                OR (a.userId IS NOT NULL AND a.userId IN (SELECT id FROM users WHERE centuryId IN (SELECT id FROM centuries WHERE cohortId = ?)))
            )`;
      params.length = 0;
      params.push(dateStr, centuryId, centuryId, centuryId, c.cohortId, c.cohortId, c.cohortId, c.cohortId);
    }

    sql += ' ORDER BY a.watchId ASC';

    const rows = db.prepare(sql).all(...params) as any[];
    return Array.isArray(rows) ? rows : [];
  } catch (e) { console.warn('getAssignmentsForCenturyOnDateDB failed', e); }
  return null;
}

/**
 * Get assignments for a specific date and watch.
 * @param date - Date string (YYYY-MM-DD).
 * @param watchId - Watch identifier.
 * @returns Array of assignments for the given date/watch or null when DB unavailable.
 */
export function getAssignmentsByDateWatchDB(date: string, watchId: any): any[] | null {
  if (!db) return null;
  try {
    if (!dbHasTable('assignments')) return null;
    const rows = db.prepare('SELECT * FROM assignments WHERE date = ? AND watchId = ?').all(date, watchId);
    return Array.isArray(rows) ? rows : [];
  } catch (e) { console.warn('getAssignmentsByDateWatchDB failed', e); }
  return null;
}

/**
 * Get the roster (assignments) for the next 7 days for a century.
 * @param centuryId - Century id to fetch roster for.
 * @returns Array of assignments in the next 7 days, or null when DB unavailable.
 */
export function getRosterForCenturyDB(centuryId: string): any[] | null {
  if (!db) return null;
  try {
    const rows = db.prepare(`SELECT * FROM assignments WHERE centuryId = ? AND date >= date('now') AND date <= date('now','+7 day') ORDER BY date ASC, watchId ASC`).all(centuryId);
    return rows;
  } catch (e) { console.warn('getRosterForCenturyDB failed', e); }
  return null;
}

/**
 * Insert an assignment row into the assignments table.
 * @param a - Assignment object with properties matching the assignments table columns.
 * @returns The inserted object on success, or null on failure.
 */
export function insertAssignmentDB(a: any): any | null {
  if (!db) return null;
  try {
    if (!dbHasTable('assignments')) return null;
    const stmt = db.prepare('INSERT INTO assignments (id, date, watchId, contuberniumId, dutyId, taskId, centuryId, userId, cohortId) VALUES (?,?,?,?,?,?,?,?,?)');
    stmt.run(
      a.id,
      a.date || null,
      a.watchId || null,
      a.contuberniumId || null,
      a.dutyId || null,
      a.taskId || null,
      a.centuryId || null,
      a.userId || null,
      a.cohortId || null
    );
    return a;
  } catch (e) { console.warn('insertAssignmentDB failed', e); }
  return null;
}

/**
 * Delete an assignment by id.
 * @param id - Assignment id to delete.
 * @returns True if a row was deleted, false otherwise.
 */
export function deleteAssignmentDB(id: string): boolean {
  if (!db) return false;
  try {
    if (!dbHasTable('assignments')) return false;
    const info = db.prepare('DELETE FROM assignments WHERE id = ?').run(id);
    return info.changes > 0;
  } catch (e) { console.warn('deleteAssignmentDB failed', e); }
  return false;
}

/**
 * Delete all assignments for a given century on a specific date.
 * @param centuryId - Century id.
 * @param dateStr - Date string (YYYY-MM-DD). If omitted, null is used.
 * @returns Number of rows deleted, or null on error.
 */
export function deleteAssignmentsForCenturyOnDateDB(centuryId: string, dateStr?: string): number | null {
  if (!db) return null;
  try {
    if (!dbHasTable('assignments')) return null;
    const info = db.prepare('DELETE FROM assignments WHERE centuryId = ? AND date = ?').run(centuryId, dateStr || null);
    return info.changes || 0;
  } catch (e) { console.warn('deleteAssignmentsForCenturyOnDateDB failed', e); }
  return null;
}

/**
 * Get an assignment row by id.
 * @param id - Assignment id to retrieve.
 * @returns Assignment row or null when not found or DB unavailable.
 */
export function getAssignmentByIdDB(id: string): any | null {
  if (!db) return null;
  try {
    if (!dbHasTable('assignments')) return null;
    const r = db.prepare('SELECT * FROM assignments WHERE id = ?').get(id);
    if (r) return r;
  } catch (e) { console.warn('getAssignmentByIdDB failed', e); }
  return null;
}
