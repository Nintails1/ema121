/**
 * User-related route handlers.
 *
 * Provides endpoints to list users by century and fetch a user's assignments.
 * Annotated with Swagger JSDoc blocks for OpenAPI generation.
 *
 * @packageDocumentation
 */

import express from 'express';
import { db, dbHasTable, getAssignmentsForUserDB, enrichAssignmentsDB, getUsersByCenturyDB } from '../libraries/dbHelpers';

const router = express.Router();

/**
 * @swagger
 * /users/{id}/assignments:
 *   get:
 *     summary: Get assignments for a user (31-day window)
 *     tags: ["Users"]
 *     operationId: getUserAssignments
 *     description: |
 *       Return an enriched list of assignments for the specified user
 *       covering a 31-day window (starting `from` if provided).
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *         description: Optional window start date (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Array of assignments
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Assignment'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id/assignments', (req, res) => {
  const userId = req.params.id;
  const from = req.query.from as string | undefined;
  const days = req.query.days ? Number(req.query.days) : undefined;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('users')) return res.status(404).json({ error: 'User not found' });
    const rows = getAssignmentsForUserDB(userId, from, days);
    if (rows === null) return res.status(500).json({ error: 'Database error' });
    const enriched = enrichAssignmentsDB(rows);
    if (enriched === null) return res.status(500).json({ error: 'Database error' });
    return res.json(enriched);
  } catch (e) {
    console.error('DB user assignments failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get users by century
 *     tags: ["Users"]
 *     operationId: listUsersByCentury
 *     description: |
 *       Return the list of users belonging to a century. Supply
 *       `centuryId` as a required query parameter.
 *     parameters:
 *       - in: query
 *         name: centuryId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of users
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 *       400:
 *         description: Missing centuryId
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Database unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', (req, res) => {
  const centuryId = req.query.centuryId as string | undefined;
  if (centuryId) {
    const dbRes = getUsersByCenturyDB(centuryId);
    if (dbRes === null) return res.status(500).json({ error: 'Database unavailable' });
    return res.json(dbRes);
  }
  return res.status(400).json({ error: 'centuryId query parameter required' });
});

export default router;
