/**
 * Database initialization and helpers for opening the local SQLite DB.
 *
 * @packageDocumentation
 */

import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';

export type DB = Database.Database | null;

const dbPathCandidates: string[] = [];
if (process.env.EMA_DB_PATH) {
  // environment override intentionally not attempted to resolve here
}
dbPathCandidates.push(path.join(process.cwd(), 'db', 'ema.db'));
dbPathCandidates.push(path.join(process.cwd(), 'resources', 'db', 'ema', 'ema.db'));

/**
 * Opened database object (or null when no DB opened).
 */
export let db: DB = null;
let dbTables: string[] = [];

for (const p of dbPathCandidates) {
  try {
    if (fs.existsSync(p)) {
      db = Database(p, { readonly: false });
      const rows = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[];
      dbTables = rows.map(r => r.name);
      console.log('dbHelpers opened DB at', p, 'tables=', dbTables);
      break;
    }
  } catch (e) {
    console.warn('dbHelpers unable to open DB at', p, e);
  }
}

/**
 * Check whether the opened DB contains a table with the given name.
 * @param name - Table name to check.
 * @returns True when table exists, false otherwise.
 */
export function dbHasTable(name: string): boolean { return db !== null && dbTables.includes(name); }
