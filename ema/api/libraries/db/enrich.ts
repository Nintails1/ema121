/**
 * Helpers to enrich assignment rows with resolved names and related data.
 *
 * @packageDocumentation
 */

import { db, dbHasTable } from './init';

/**
 * Enrich assignment rows with human-friendly assignee names and origin century info.
 * This function performs bulk lookups for users, contubernia, centuries and cohorts
 * to avoid per-row queries.
 * @param rows - Array of assignment rows to enrich.
 * @returns Array of enriched assignment rows or null when DB unavailable.
 */
export function enrichAssignmentsDB(rows: any[]): any[] | null {
  if (!db) return null;
  try {
    if (!rows || !Array.isArray(rows)) return [];
    const contIds = new Set<string>();
    const userIds = new Set<string>();
    const centuryIds = new Set<string>();
    const cohortIds = new Set<string>();
    const originCenturyIds = new Set<string>();

    for (const r of rows) {
      if (!r || typeof r !== 'object') continue;
      if (r.contuberniumId) contIds.add(r.contuberniumId);
      if (r.userId) userIds.add(r.userId);
      if (r.centuryId) centuryIds.add(r.centuryId);
      if (r.cohortId) cohortIds.add(r.cohortId);
      if (r.originCenturyId) originCenturyIds.add(r.originCenturyId);
    }

    const toParams = (s: Set<string>) => Array.from(s);
    const inClause = (arr: string[]) => arr.length ? `(${arr.map(() => '?').join(',')})` : null;

    const contMap: Record<string, any> = {};
    if (contIds.size && dbHasTable('contubernia')) {
      const ids = toParams(contIds);
      const sql = `SELECT id,name,centuryId FROM contubernia WHERE id IN ${inClause(ids)}`;
      const got = db.prepare(sql).all(...ids) as any[];
      for (const c of got) contMap[c.id] = c;
    }

    const userMap: Record<string, any> = {};
    if (userIds.size && dbHasTable('users')) {
      const ids = toParams(userIds);
      const sql = `SELECT id,name,centuryId,contuberniumId FROM users WHERE id IN ${inClause(ids)}`;
      const got = db.prepare(sql).all(...ids) as any[];
      for (const u of got) userMap[u.id] = u;
    }

    const centuryMap: Record<string, any> = {};
    const allCenturyIds = new Set<string>([...centuryIds, ...originCenturyIds]);
    if (allCenturyIds.size && dbHasTable('centuries')) {
      const ids = toParams(allCenturyIds);
      const sql = `SELECT id,name FROM centuries WHERE id IN ${inClause(ids)}`;
      const got = db.prepare(sql).all(...ids) as any[];
      for (const c of got) centuryMap[c.id] = c;
    }

    const cohortMap: Record<string, any> = {};
    if (cohortIds.size && dbHasTable('cohorts')) {
      const ids = toParams(cohortIds);
      const sql = `SELECT id,name FROM cohorts WHERE id IN ${inClause(ids)}`;
      const got = db.prepare(sql).all(...ids) as any[];
      for (const c of got) cohortMap[c.id] = c;
    }

    return rows.map((r: any) => {
      const out: any = { ...r };
      try {
        if (out.contuberniumId) {
          const c = contMap[out.contuberniumId];
          out.assigneeContuberniumName = c ? (c.name || c.id) : out.contuberniumId;
          if (!out.originCenturyId && c && c.centuryId) out.originCenturyId = c.centuryId;
        }

        if (out.userId) {
          const u = userMap[out.userId];
          out.assigneeUserName = u ? (u.name || u.id) : out.userId;
          if (!out.originCenturyId && u && u.centuryId) out.originCenturyId = u.centuryId;
        }

        if (out.centuryId) {
          const cent = centuryMap[out.centuryId];
          out.assigneeCenturyName = cent ? (cent.name || cent.id) : out.centuryId;
          if (!out.originCenturyId) out.originCenturyId = out.centuryId;
        }

        if (out.cohortId) {
          const cid = out.cohortId;
          try {
            if (dbHasTable('cohorts')) {
              const cr = cohortMap[cid];
              out.assigneeCohortName = cr ? (cr.name || cr.id) : cid;
            } else {
              out.assigneeCohortName = cid;
            }
          } catch (_e) {
            out.assigneeCohortName = cid;
          }
        }

        if (out.originCenturyId) {
          const oc = centuryMap[out.originCenturyId];
          out.originCenturyName = oc ? (oc.name || oc.id) : out.originCenturyId;
        } else {
          if (out.contuberniumId) {
            const cc = contMap[out.contuberniumId];
            if (cc && cc.centuryId) {
              out.originCenturyId = cc.centuryId;
              const oc = centuryMap[out.originCenturyId];
              out.originCenturyName = oc ? (oc.name || oc.id) : out.originCenturyId;
            }
          } else if (out.userId) {
            const uu = userMap[out.userId];
            if (uu && uu.centuryId) {
              out.originCenturyId = uu.centuryId;
              const oc = centuryMap[out.originCenturyId];
              out.originCenturyName = oc ? (oc.name || oc.id) : out.originCenturyId;
            }
          }
        }
      } catch (e) {
        // ignore enrichment errors
      }
      return out;
    });
  } catch (e) { console.warn('enrichAssignmentsDB failed', e); }
  return null;
}

/**
 * Return a small set of representative users for logging/startup display.
 * The result includes a prefect sample, a centurion with sample members, and
 * an example cohort centurion when available.
 * @returns Object containing representative user samples or null when DB unavailable.
 */
export function getRepresentativeUsersDB(): any | null {
  if (!db) return null;
  try {
    const rep: any = { prefect: null, centurionSample: null, cohortCenturion: null };
    try {
      if (dbHasTable('users')) rep.prefect = db.prepare("SELECT id,name,roleId as role,centuryId,contuberniumId FROM users WHERE roleId = 'PREFECT' LIMIT 1").get() || null;
    } catch (e) { /* ignore */ }

    try {
      if (dbHasTable('users')) {
        const cent = db.prepare("SELECT id,name,roleId as role,centuryId FROM users WHERE roleId = 'CENTURION' LIMIT 1").get() as any | undefined;
        if (cent && cent.centuryId) {
          const members = db.prepare('SELECT id,name,roleId as role,centuryId,contuberniumId FROM users WHERE centuryId = ? AND id != ? ORDER BY name ASC LIMIT 3').all(cent.centuryId, cent.id);
          rep.centurionSample = { centurion: cent, members: members || [] };
        }
      }
    } catch (e) { /* ignore */ }

    try {
      if (dbHasTable('cohorts')) {
        const cohortRow = db.prepare('SELECT id as cohortId, centuryId FROM cohorts LIMIT 1').get() as any | undefined;
        if (cohortRow && cohortRow.centuryId) {
          const centForCohort = db.prepare('SELECT id,name,roleId as role,centuryId,contuberniumId FROM users WHERE id = (SELECT centurionId FROM centuries WHERE id = ?) LIMIT 1').get(cohortRow.centuryId) || null;
          rep.cohortCenturion = { cohortId: cohortRow.cohortId, centuryId: cohortRow.centuryId, centurion: centForCohort };
        }
      } else if (dbHasTable('centuries')) {
        const centry = db.prepare('SELECT id as centuryId, centurionId FROM centuries WHERE centurionId IS NOT NULL LIMIT 1').get() as any | undefined;
        if (centry && centry.centurionId) {
          const cuser = db.prepare('SELECT id,name,roleId as role,centuryId,contuberniumId FROM users WHERE id = ? LIMIT 1').get(centry.centurionId) || null;
          rep.cohortCenturion = { centuryId: centry.centuryId, centurion: cuser };
        }
      }
    } catch (e) { /* ignore */ }

    return rep;
  } catch (e) { console.warn('getRepresentativeUsersDB failed', e); }
  return null;
}
