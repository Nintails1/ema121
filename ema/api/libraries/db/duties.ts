/**
 * Database helpers for duties and rotation.
 *
 * @packageDocumentation
 */

import { db, dbHasTable } from './init';

/**
 * Retrieve a duty record by id.
 * @param id - Duty id to fetch.
 * @returns Duty row or null when DB unavailable or not found.
 */
export function getDutyByIdDB(id: string): any | null {
  if (!db) return null;
  try {
    if (dbHasTable('duties')) {
      return db.prepare('SELECT id,name,position FROM duties WHERE id=?').get(id);
    }
  } catch (e) { console.warn('getDutyByIdDB failed', e); }
  return null;
}

/**
 * Get the ordered list of duty ids used for rotation.
 * @returns Array of duty ids in rotation order, or null when DB unavailable.
 */
export function getRotationListDB(): string[] | null {
  if (!db) return null;
  try {
    if (dbHasTable('duties')) {
      return db.prepare('SELECT id FROM duties ORDER BY position ASC').all().map((r: any) => r.id);
    }
  } catch (e) { console.warn('getRotationListDB failed', e); }
  return null;
}

/**
 * List all duties ordered by their position.
 * @returns Array of duty rows or null when DB unavailable.
 */
export function getAllDutiesDB(): any[] | null {
  if (!db) return null;
  try {
    if (!dbHasTable('duties')) return null;
    return db.prepare('SELECT * FROM duties ORDER BY position ASC').all();
  } catch (e) { console.warn('getAllDutiesDB failed', e); }
  return null;
}

/**
 * Create a new duty row. Handles presence/absence of `position` column.
 * @param name - Duty display name.
 * @param id - Optional id to use; if omitted a generated id will be created.
 * @returns Created duty row or null on failure.
 */
export function createDutyDB(name: string, id?: string): any | null {
  if (!db) return null;
  try {
    if (!dbHasTable('duties')) return null;
    const pdb = db!;
    const cols = pdb.prepare("PRAGMA table_info('duties')").all().map((r: any) => r.name);
    const hasPos = cols.includes('position');
    const nid = id || `d-${Date.now()}`;
    if (hasPos) {
      const row = pdb.prepare('SELECT MAX(position) as m FROM duties').get() as { m: number } | undefined;
      const newPos = (row && typeof row.m === 'number') ? row.m + 1 : 1;
      pdb.prepare('INSERT INTO duties (id,name,position) VALUES (?,?,?)').run(nid, name, newPos);
    } else {
      pdb.prepare('INSERT INTO duties (id,name) VALUES (?,?)').run(nid, name);
    }
    return getDutyByIdDB(nid);
  } catch (e) { console.warn('createDutyDB failed', e); }
  return null;
}

/**
 * Update a duty record fields (name and/or position).
 * @param id - Duty id to update.
 * @param fields - Object containing optional `name` and/or `position` fields.
 * @returns Updated duty row or null on failure.
 */
export function updateDutyDB(id: string, fields: { name?: string, position?: number }): any | null {
  if (!db) return null;
  try {
    if (!dbHasTable('duties')) return null;
    const pdb = db!;
    const parts: string[] = [];
    const vals: any[] = [];
    if (typeof fields.name === 'string') { parts.push('name = ?'); vals.push(fields.name); }
    if (typeof fields.position === 'number') { parts.push('position = ?'); vals.push(fields.position); }
    if (parts.length === 0) return getDutyByIdDB(id);
    vals.push(id);
    pdb.prepare(`UPDATE duties SET ${parts.join(', ')} WHERE id = ?`).run(...vals);
    return getDutyByIdDB(id);
  } catch (e) { console.warn('updateDutyDB failed', e); }
  return null;
}

/**
 * Delete a duty by id.
 * @param id - Duty id to delete.
 * @returns True when a row was deleted, false otherwise.
 */
export function deleteDutyDB(id: string): boolean {
  if (!db) return false;
  try {
    if (!dbHasTable('duties')) return false;
    const info = db.prepare('DELETE FROM duties WHERE id = ?').run(id);
    return info.changes > 0;
  } catch (e) { console.warn('deleteDutyDB failed', e); }
  return false;
}

/**
 * Swap two duties by exchanging their ordering column value.
 * Handles several possible column names for backward compatibility.
 * @param id - First duty id.
 * @param otherId - Second duty id.
 * @returns Updated duties rows array or null on failure.
 */
export function swapDutiesDB(id: string, otherId: string): any[] | null {
  if (!db) return null;
  try {
    const pdb = db!;
    if (dbHasTable('duties')) {
      const cols = pdb.prepare("PRAGMA table_info('duties')").all().map((r: any) => r.name);
      const orderCol = cols.includes('position') ? 'position' : (cols.includes('ordercol') ? 'ordercol' : (cols.includes('"order"') ? '"order"' : (cols.includes('ord') ? 'ord' : null)));
      if (orderCol) {
        const a = pdb.prepare(`SELECT ${orderCol} as pos FROM duties WHERE id=?`).get(id) as { pos: number } | undefined;
        const b = pdb.prepare(`SELECT ${orderCol} as pos FROM duties WHERE id=?`).get(otherId) as { pos: number } | undefined;
        if (a && b && typeof a.pos === 'number' && typeof b.pos === 'number') {
          const t = pdb.transaction(() => {
            const tempPos = -Math.abs(Date.now());
            pdb.prepare(`UPDATE duties SET ${orderCol}=? WHERE id=?`).run(tempPos, id);
            pdb.prepare(`UPDATE duties SET ${orderCol}=? WHERE id=?`).run(a.pos, otherId);
            pdb.prepare(`UPDATE duties SET ${orderCol}=? WHERE id=?`).run(b.pos, id);
          });
          t();
          return pdb.prepare('SELECT * FROM duties').all();
        }
      }
    }
  } catch (e) { console.warn('swapDutiesDB failed', e); }
  return null;
}
