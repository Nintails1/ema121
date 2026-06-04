/**
 * libraries/dbHelpers.ts
 *
 * Database helper utilities for the Isca Augusta Duty Roster API.
 *
 * Purpose:
 *  - Initialize a connection to a local SQLite database located under
 *    `resources/db/ema` (tries common filenames).
 *  - Provide small, focused helper functions for querying users,
 *    contubernia, assignments and swapping duty order.
 *
 * Notes:
 *  - This module has been split into the files under the db directory.
 * 
 * @packageDocumentation
 */


export * from './db';

