/**
 * Lookup helpers for users, centuries, contubernia and cohorts.
 *
 * @packageDocumentation
 */

import { db, dbHasTable } from './init';

/**
 * Find a user by id (case-insensitive).
 * @param id - User id to search for.
 * @returns User row or null when not found or DB unavailable.
 */
export function findUserByIdDB(id: string): any | null {
  if (!db) return null;
  try {
    if (dbHasTable('users')) {
      return db.prepare('SELECT id,name,roleId,centuryId,contuberniumId FROM users WHERE id=? LIMIT 1').get(id.toLowerCase());
    }
  } catch (e) { console.warn('findUserByIdDB failed', e); }
  return null;
}

/**
 * Get users that belong to a given century.
 * @param centuryId - Century id to filter users by.
 * @returns Array of user rows or null when DB unavailable.
 */
export function getUsersByCenturyDB(centuryId: string): any[] | null {
  if (!db) return null;
  try {
    if (dbHasTable('users')) {
      return db.prepare('SELECT id,name,roleId,centuryId,contuberniumId FROM users WHERE centuryId=?').all(centuryId);
    }
  } catch (e) { console.warn('getUsersByCenturyDB failed', e); }
  return null;
}

/**
 * List contubernia for a century.
 * @param centuryId - Century id to fetch contubernia for.
 * @returns Array of contubernia rows or null when DB unavailable.
 */
export function getContuberniaByCenturyDB(centuryId: string): any[] | null {
  if (!db) return null;
  try {
    if (dbHasTable('contubernia')) {
      return db.prepare('SELECT id,centuryId,name FROM contubernia WHERE centuryId=?').all(centuryId);
    }
  } catch (e) { console.warn('getContuberniaByCenturyDB failed', e); }
  return null;
}

/**
 * Get a contubernium row by id.
 * @param id - Contubernium id.
 * @returns Contubernium row or null when not found or DB unavailable.
 */
export function getContuberniumByIdDB(id: string): any | null {
  if (!db) return null;
  try {
    if (dbHasTable('contubernia')) {
      return db.prepare('SELECT id,centuryId,name FROM contubernia WHERE id=?').get(id);
    }
  } catch (e) { console.warn('getContuberniumByIdDB failed', e); }
  return null;
}

/**
 * Get all centuries.
 * @returns Array of century rows or null when DB unavailable.
 */
export function getCenturiesDB(): any[] | null {
  if (!db) return null;
  try {
    if (dbHasTable('centuries')) {
      return db.prepare('SELECT id,name,centurionId FROM centuries').all();
    }
  } catch (e) { console.warn('getCenturiesDB failed', e); }
  return null;
}

/**
 * Get the century id that a contubernium belongs to.
 * @param contId - Contubernium id.
 * @returns Century id string or null when not found or DB unavailable.
 */
export function getCenturyOfContuberniumDB(contId: string): string | null {
  if (!db) return null;
  try {
    if (!dbHasTable('contubernia')) return null;
    const row = db.prepare('SELECT centuryId FROM contubernia WHERE id = ? LIMIT 1').get(contId) as any | undefined;
    return row ? row.centuryId : null;
  } catch (e) { console.warn('getCenturyOfContuberniumDB failed', e); }
  return null;
}

/**
 * Get a cohort row by id.
 * @param id - Cohort id.
 * @returns Cohort row or null when not found or DB unavailable.
 */
export function getCohortByIdDB(id: string): any | null {
  if (!db) return null;
  try {
    if (!dbHasTable('cohorts')) return null;
    return db.prepare('SELECT id,centuryId FROM cohorts WHERE id = ? LIMIT 1').get(id);
  } catch (e) { console.warn('getCohortByIdDB failed', e); }
  return null;
}

/**
 * Get a century row by id.
 * @param centuryId - Century id.
 * @returns Century row or null when not found or DB unavailable.
 */
export function getCenturyByIdDB(centuryId: string): any | null {
  if (!db) return null;
  try {
    if (!dbHasTable('centuries')) return null;
    return db.prepare('SELECT id,cohortId FROM centuries WHERE id = ?').get(centuryId) || null;
  } catch (e) { console.warn('getCenturyByIdDB failed', e); }
  return null;
}

/**
 * Get a cohort row for the provided century id (if any).
 * @param centuryId - Century id to lookup.
 * @returns Cohort row or null when not found or DB unavailable.
 */
export function getCohortByCenturyIdDB(centuryId: string): any | null {
  if (!db) return null;
  try {
    if (!dbHasTable('cohorts')) return null;
    return db.prepare('SELECT id,name,centuryId FROM cohorts WHERE centuryId = ? LIMIT 1').get(centuryId) || null;
  } catch (e) { console.warn('getCohortByCenturyIdDB failed', e); }
  return null;
}

/**
 * Get the centurion user id for a given century.
 * @param centuryId - Century id to lookup.
 * @returns Centurion user id string or null when not found/DB unavailable.
 */
export function getCenturionIdForCenturyDB(centuryId: string): string | null {
  if (!db) return null;
  try {
    if (!dbHasTable('centuries')) return null;
    const r = db.prepare('SELECT centurionId FROM centuries WHERE id = ? LIMIT 1').get(centuryId) as any | undefined;
    return r ? r.centurionId : null;
  } catch (e) { console.warn('getCenturionIdForCenturyDB failed', e); }
  return null;
}

/**
 * Check whether a given century belongs to a cohort.
 * @param centuryId - Century id to check.
 * @param cohortId - Cohort id to check against.
 * @returns True when the century belongs to the cohort, false otherwise.
 */
export function centuryBelongsToCohortDB(centuryId: string | null, cohortId: string | null): boolean {
  if (!db) return false;
  try {
    if (!centuryId || !cohortId) return false;
    const row = db.prepare('SELECT 1 FROM centuries WHERE id = ? AND cohortId = ? LIMIT 1').get(centuryId, cohortId);
    return !!row;
  } catch (e) { console.warn('centuryBelongsToCohortDB failed', e); }
  return false;
}
