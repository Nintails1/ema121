/**
 * Authentication and authorization middleware helpers.
 *
 * Provides `requireAuth`, `requireRoles` and other helpers used by route
 * modules to enforce access control.
 *
 * @packageDocumentation
 */

import { Request, Response, NextFunction } from 'express';
import { findUserByIdDB, getCohortByCenturyIdDB, getCenturionIdForCenturyDB, centuryBelongsToCohortDB } from '../libraries/dbHelpers';

/**
 * Extract a user object from a token string of the form `token-<userid>`.
 *
 * @param token - A token string (without the "Bearer " prefix) or undefined.
 * @returns The user object returned by `findUserByIdDB(id)` or `null` if the
 *          token is missing, malformed, the user can't be found, or a DB
 *          error occurs.
 */
export function getUserFromToken(token: string | undefined) {
  if (!token) return null;
  const m = token.match(/^token-(.+)$/);
  if (!m) return null;
  try { return findUserByIdDB(m[1]); } catch (e) { console.warn('getUserFromToken failed', e); return null; }
}

/**
 * Express middleware that requires a valid Bearer token and attaches the
 * corresponding `user` object to `req`.
 *
 * Behavior:
 * - If the `Authorization` header is missing or does not start with
 *   `Bearer `, responds with HTTP 401.
 * - If the token cannot be resolved to a user, responds with HTTP 401.
 * - On success sets `(req as any).user = <user>` and calls `next()`.
 *
 * @param req - Express request
 * @param res - Express response
 * @param next - Express next function
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const auth = (req.headers.authorization || '') as string;
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  const token = auth.slice(7);
  const user = getUserFromToken(token);
  if (!user) return res.status(401).json({ error: 'Invalid token' });
  (req as any).user = user;
  next();
}

/**
 * Factory that returns middleware checking that the authenticated user has
 * at least one of the supplied roles. Use like `requireRoles('PREFECT')`.
 *
 * @param roles - One or more role identifiers (e.g. 'PREFECT', 'CENTURION')
 * @returns Express middleware which responds HTTP 401 if not authenticated
 *          or HTTP 403 if the user's role is not allowed.
 */
export function requireRoles(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });
    if (!roles.includes(user.roleId)) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}

/**
 * Middleware enforcing that the requesting user may access or modify data
 * scoped to a specific century.
 *
 * Rules:
 * - `PREFECT` may access any century.
 * - A `CENTURION` may access their own century (matches `user.centuryId`).
 * - Otherwise responds with HTTP 403.
 *
 * The century id is read from `req.params.id` or `req.body.centuryId`.
 */
export function requireCenturyAccess(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  const centuryId = req.params.id || req.body && req.body.centuryId;
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  if (user.roleId === 'PREFECT') return next();
  if (user.centuryId && centuryId && user.centuryId === centuryId) return next();
  return res.status(403).json({ error: 'Forbidden' });
}

/**
 * Check whether the requesting user is the pilus prior for the given cohort
 * (i.e. the centurion of the cohort's primary century) and therefore is
 * allowed to delete cohort-level assignments.
 *
 * @param requestingUser - The authenticated user object (may be `null`)
 * @param cohortRow - Cohort DB row containing at least `centuryId`
 * @returns `true` when the requesting user is the pilus prior, otherwise `false`.
 */
export function pilusPriorAllowedToDeleteCohortAssignment(requestingUser: any, cohortRow: any) {
  if (!requestingUser) return false;
  const pilusPriorUserId = getCenturionIdForCenturyDB(cohortRow.centuryId);
  return requestingUser.id === pilusPriorUserId;
}
