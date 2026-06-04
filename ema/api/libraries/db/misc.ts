/**
 * Miscellaneous small database helpers (watches, tasks).
 *
 * @packageDocumentation
 */

import { db, dbHasTable } from './init';

/**
 * List watch definitions ordered by start hour.
 * @returns Array of watch rows or null when DB unavailable.
 */
export function getWatchesDB(): any[] | null {
  if (!db) return null;
  try {
    if (!dbHasTable('watches')) return null;
    return db.prepare('SELECT id,name,startHour,endHour FROM watches ORDER BY startHour ASC').all();
  } catch (e) { console.warn('getWatchesDB failed', e); }
  return null;
}

/**
 * List all tasks ordered by name.
 * @returns Array of task rows or null when DB unavailable.
 */
export function getAllTasksDB(): any[] | null {
  if (!db) return null;
  try {
    if (!dbHasTable('tasks')) return null;
    return db.prepare('SELECT * FROM tasks ORDER BY name ASC').all();
  } catch (e) { console.warn('getAllTasksDB failed', e); }
  return null;
}
