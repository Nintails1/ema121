/**
 * Route handlers for assignment-related endpoints.
 *
 * These routes provide CRUD operations for duty assignments and are
 * annotated with OpenAPI `@swagger` blocks for Swagger UI. The module
 * re-exports the Express `Router` instance as the default export.
 *
 * @packageDocumentation
 */

import express from 'express';
import { requireAuth, requireRoles } from '../middleware/auth';
import {
  db,
  findUserByIdDB,
  getAssignmentsByDateWatchDB,
  getAssignmentsByContuberniumDB,
  getAssignmentsByUserIdDB,
  insertAssignmentDB,
  getAssignmentByIdDB,
  deleteAssignmentDB,
  getCenturyOfContuberniumDB,
  centuryBelongsToCohortDB,
  getCohortByIdDB,
  getCenturionIdForCenturyDB
} from '../libraries/dbHelpers';

const router = express.Router();

/**
 * @swagger
 * /assignments:
 *   post:
 *     summary: Create a duty assignment
 *     tags: ["Assignments"]
 *     operationId: createAssignment
 *     description: |
 *       Create an assignment for a specific `date` and `watchId`.
 *       The body must include exactly one assignee identifier (one of
 *       `userId`, `contuberniumId`, `centuryId`, or `cohortId`) and either
 *       `dutyId` or `taskId`. Returns 201 and the created `Assignment` on success,
 *       or 409 when overlaps are detected.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *               watchId:
 *                 type: string
 *               dutyId:
 *                 type: string
 *               taskId:
 *                 type: string
 *               contuberniumId:
 *                 type: string
 *               userId:
 *                 type: string
 *               centuryId:
 *                 type: string
 *               cohortId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Assignment created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Assignment'
 *       400:
 *         description: Missing required fields or invalid payload
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Conflict detected (overlap)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Database error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', requireAuth, requireRoles('CENTURION','PREFECT'), (req, res) => {
  const { date, watchId, dutyId, taskId, contuberniumId, userId, centuryId, cohortId } = req.body || {};
  const requestingUser = (req as any).user;
  if (!date || !watchId) return res.status(400).json({ error: 'Missing required fields: date and watchId' });
  if (!db) return res.status(500).json({ error: 'Database unavailable' });

  if (requestingUser.roleId === 'CENTURION' && requestingUser.centuryId && centuryId && requestingUser.centuryId !== centuryId) {
    return res.status(403).json({ error: 'Centurion may only create assignments for their own century' });
  }

  const assigneeCount = (userId ? 1 : 0) + (contuberniumId ? 1 : 0) + (centuryId ? 1 : 0) + (cohortId ? 1 : 0);
  if (assigneeCount !== 1) return res.status(400).json({ error: 'Exactly one assignee (userId, contuberniumId, centuryId or cohortId) must be provided' });
  if ((dutyId ? 1 : 0) + (taskId ? 1 : 0) !== 1) return res.status(400).json({ error: 'Either dutyId or taskId must be provided' });

  try {
    const existing = getAssignmentsByDateWatchDB(date, watchId) as any[];
    const normalize = (a: any) => ({ userId: a.userId || null, contuberniumId: a.contuberniumId || null, centuryId: a.centuryId || null, cohortId: a.cohortId || null });
    const centuryOfCont = (contId: string | null) => { if (!contId) return null; return getCenturyOfContuberniumDB(contId); };

    for (const raw of existing) {
      const a = normalize(raw);
      if (contuberniumId) {
        const contCentury = centuryOfCont(contuberniumId);
        if (a.contuberniumId === contuberniumId) return res.status(409).json({ error: 'Conflict detected: contubernium already assigned' });
        if (a.userId) {
          const u = findUserByIdDB(a.userId) as any | undefined;
          if (u && u.contuberniumId === contuberniumId) return res.status(409).json({ error: 'Conflict detected: a member of this contubernium is already assigned' });
        }
        if (a.centuryId && contCentury && a.centuryId === contCentury) return res.status(409).json({ error: 'Conflict detected: century assignment conflicts with contubernium' });
        if (a.cohortId && contCentury && centuryBelongsToCohortDB(contCentury, a.cohortId)) return res.status(409).json({ error: 'Conflict detected: cohort assignment conflicts with contubernium' });
      }

      if (userId) {
        if (a.userId === userId) return res.status(409).json({ error: 'Conflict detected: user already assigned' });
        if (a.contuberniumId) {
          const u = findUserByIdDB(userId) as any | undefined;
          if (u && u.contuberniumId && u.contuberniumId === a.contuberniumId) return res.status(409).json({ error: "Conflict detected: user's contubernium already assigned" });
        }
        if (a.centuryId) {
          const u = findUserByIdDB(userId) as any | undefined;
          if (u && u.centuryId && u.centuryId === a.centuryId) return res.status(409).json({ error: "Conflict detected: user's century already assigned" });
        }
        if (a.cohortId) {
          const u = findUserByIdDB(userId) as any | undefined;
          if (u && u.centuryId && centuryBelongsToCohortDB(u.centuryId, a.cohortId)) return res.status(409).json({ error: 'Conflict detected: cohort assignment affects user' });
        }
      }

      if (centuryId) {
        if (a.centuryId === centuryId) return res.status(409).json({ error: 'Conflict detected: century already assigned' });
        if (a.contuberniumId) {
          const ccent = centuryOfCont(a.contuberniumId);
          if (ccent === centuryId) return res.status(409).json({ error: 'Conflict detected: a contubernium in this century is already assigned' });
        }
        if (a.userId) {
          const ucent = findUserByIdDB(a.userId) as any | undefined;
          if (ucent && ucent.centuryId === centuryId) return res.status(409).json({ error: 'Conflict detected: a member of this century is already assigned' });
        }
      }

      if (cohortId) {
        if (a.cohortId === cohortId) return res.status(409).json({ error: 'Conflict detected: cohort already assigned' });
        if (a.centuryId) {
          if (centuryBelongsToCohortDB(a.centuryId, cohortId)) return res.status(409).json({ error: 'Conflict detected: a century in this cohort is already assigned' });
        }
        if (a.contuberniumId) {
          const ccent = centuryOfCont(a.contuberniumId);
          if (ccent && centuryBelongsToCohortDB(ccent, cohortId)) return res.status(409).json({ error: 'Conflict detected: a contubernium in this cohort is already assigned' });
        }
        if (a.userId) {
          const ucent = findUserByIdDB(a.userId) as any | undefined;
          const row = ucent ? centuryBelongsToCohortDB(ucent.centuryId, cohortId) : false;
          if (row) return res.status(409).json({ error: 'Conflict detected: a user in this cohort is already assigned' });
        }
      }
    }
  } catch (e) {
    console.error('DB overlap check failed', e);
    return res.status(500).json({ error: 'Database error' });
  }

  const id = `a-${Date.now()}`;
  const assignment: any = { id, date, watchId, contuberniumId: contuberniumId || null, userId: userId || null, centuryId: centuryId || null, cohortId: cohortId || null, dutyId: dutyId || null, taskId: taskId || null };
  const dbInserted = insertAssignmentDB(assignment);
  if (!dbInserted) return res.status(500).json({ error: 'Unable to insert assignment' });
  return res.status(201).json(assignment);
});

/**
 * @swagger
 * /assignments/{id}:
 *   delete:
 *     summary: Delete a duty assignment by id
 *     tags: ["Assignments"]
 *     operationId: deleteAssignment
 *     description: |
 *       Delete the assignment identified by `id`. Cohort-level deletions
 *       have extra restrictions: only the pilus prior may delete cohort
 *       assignments.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *       404:
 *         description: Not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Database error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/:id', requireAuth, (req, res) => {
  const id = req.params.id;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  const requestingUser = (req as any).user;
  try {
    const a = getAssignmentByIdDB(id) as any | undefined;
    if (!a) return res.status(404).json({ error: 'Not found' });
    if (a.cohortId) {
      const cohortRow = getCohortByIdDB(a.cohortId) as any | undefined;
      if (!cohortRow) return res.status(404).json({ error: 'Cohort not found' });
      const pilusPriorUserId = getCenturionIdForCenturyDB(cohortRow.centuryId);
      if (!pilusPriorUserId) return res.status(403).json({ error: 'Not allowed to delete cohort assignment' });
      if (!requestingUser || requestingUser.id !== pilusPriorUserId) return res.status(403).json({ error: 'Only the pilus prior may delete cohort assignments' });
    }
    const ok = deleteAssignmentDB(id);
    if (ok) return res.status(200).json({ success: true });
    return res.status(404).json({ error: 'Not found' });
  } catch (e) {
    console.error('DB delete failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /assignments:
 *   get:
 *     summary: Query assignments by contuberniumId or userId
 *     tags: ["Assignments"]
 *     operationId: queryAssignments
 *     description: |
 *       Query assignments filtered by `contuberniumId` or `userId`. The
 *       results are enriched and suitable for client display.
 *     parameters:
 *       - in: query
 *         name: contuberniumId
 *         schema:
 *           type: string
 *         description: Filter by contubernium id
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *         description: Filter by user id
 *     responses:
 *       200:
 *         description: Array of assignments
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Assignment'
 *       500:
 *         description: Database error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', (req, res) => {
  const contuberniumId = req.query.contuberniumId as string | undefined;
  const userId = req.query.userId as string | undefined;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (contuberniumId) {
      const rows = getAssignmentsByContuberniumDB(contuberniumId);
      if (rows === null) return res.status(500).json({ error: 'Database error' });
      return res.json(rows);
    }
    if (userId) {
      const rows = getAssignmentsByUserIdDB(userId);
      if (rows === null) return res.status(500).json({ error: 'Database error' });
      return res.json(rows);
    }
    return res.json([]);
  } catch (e) {
    console.error('DB query assignments failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

export default router;
