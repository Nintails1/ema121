import express from 'express';
import { requireAuth } from '../middleware/auth';
import {
  db,
  dbHasTable,
  getRosterForCenturyDB,
  enrichAssignmentsDB,
  getContuberniaByCenturyDB,
  getContuberniumByIdDB,
  getDutyForCenturyOnDateDB,
  getWatchesDB,
  getDutiesForDateDB,
  getNextUnassignedDateDB,
  getAssignmentsForCenturyOnDateDB,
  deleteAssignmentsForCenturyOnDateDB,
  getCenturyByIdDB,
  getCohortByCenturyIdDB,
  getCenturiesDB
} from '../libraries/dbHelpers';

/**
 * Century-related route handlers.
 *
 * Endpoints for fetching century rosters, contubernia lists and computed duties.
 * Documented with OpenAPI `@swagger` blocks.
 *
 * @packageDocumentation
 */

const router = express.Router();

/**
 * @swagger
 * /centuries/{id}/roster:
 *   get:
 *     summary: Get roster assignments for a century (next 7 days)
 *     tags: ["Centuries"]
 *     operationId: getCenturyRoster
 *     description: |
 *       Returns the next seven days of duty assignments for the specified
 *       century, enriched with resolved user and duty names. Requires a
 *       valid `Authorization` header. Centurions can only request their own
 *       century; Prefects may request any century.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Century ID
 *     responses:
 *       200:
 *         description: A list of duty assignments
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Assignment'
 *       500:
 *         description: Database unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id/roster', requireAuth, (req, res) => {
  const centuryId = req.params.id;
  const dbRes = getRosterForCenturyDB(centuryId);
  if (dbRes === null) return res.status(500).json({ error: 'Database unavailable' });
  const enriched = enrichAssignmentsDB(dbRes);
  if (enriched === null) return res.status(500).json({ error: 'Database unavailable' });
  return res.json(enriched);
});

/**
 * @swagger
 * /centuries/{id}/contubernia:
 *   get:
 *     summary: Get contubernia for a century
 *     tags: ["Centuries"]
 *     operationId: getContuberniaByCentury
 *     description: |
 *       Return the list of contubernia (squads) that belong to the specified
 *       century. Useful for populating selection lists when creating assignments.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Century ID
 *     responses:
 *       200:
 *         description: List of contubernia
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Contubernium'
 *       500:
 *         description: Database unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id/contubernia', (req, res) => {
  const centuryId = req.params.id;
  const dbRes = getContuberniaByCenturyDB(centuryId);
  if (dbRes === null) return res.status(500).json({ error: 'Database unavailable' });
  return res.json(dbRes);
});

/**
 * @swagger
 * /centuries/{id}/duty/{date}:
 *   get:
 *     summary: Get duty assigned to a century on a specific day
 *     tags: ["Centuries"]
 *     operationId: getDutyForCenturyOnDate
 *     description: |
 *       Compute the rotation-based duty for a given century on the
 *       provided date. The `date` must be in `YYYY-MM-DD` format.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *         description: Date in YYYY-MM-DD
 *     responses:
 *       200:
 *         description: Duty details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Duty'
 *       404:
 *         description: Century not found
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
router.get('/:id/duty/:date', (req, res) => {
  const centuryId = req.params.id;
  const date = req.params.date as string | undefined;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('centuries')) return res.status(404).json({ error: 'Century not found' });
    const c = getCenturyByIdDB(centuryId) as any | undefined;
    if (!c) return res.status(404).json({ error: 'Century not found' });
    const duty = getDutyForCenturyOnDateDB(centuryId, date);
    if (duty === null) return res.status(500).json({ error: 'Database unavailable' });
    return res.json(duty);
  } catch (e) {
    console.error('century duty lookup failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /centuries/duties/{date}:
 *   get:
 *     summary: Get duties for all centuries on a specific date
 *     tags: ["Centuries"]
 *     operationId: listDutiesForDate
 *     description: |
 *       Return the duty assignments for every century on the given `date`.
 *     parameters:
 *       - in: path
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *         description: Date in YYYY-MM-DD
 *     responses:
 *       200:
 *         description: Array of century duty objects
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   dutyId:
 *                     type: string
 *                   centuryId:
 *                     type: string
 *       500:
 *         description: Database error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/duties/:date', (req, res) => {
  const date = req.params.date as string | undefined;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    const dutyList = getDutiesForDateDB(date);
    if (dutyList === null) return res.status(500).json({ error: 'Database unavailable' });
    return res.json(dutyList);
  } catch (e) {
    console.error('centuries duties lookup failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /centuries/{id}/next-unassigned:
 *   get:
 *     summary: Find the next unassigned rotation date for a century
 *     tags: ["Centuries"]
 *     operationId: getNextUnassignedDate
 *     description: |
 *       Search forward to find the next date where the century has a
 *       rotation duty but no assignment exists. Returns `{ date: "YYYY-MM-DD" }`.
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
 *         description: Starting date (YYYY-MM-DD)
 *       - in: query
 *         name: maxDays
 *         schema:
 *           type: integer
 *         description: Maximum days to search
 *     responses:
 *       200:
 *         description: Found date
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 date:
 *                   type: string
 *                   format: date
 *       404:
 *         description: Not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id/next-unassigned', (req, res) => {
  const centuryId = req.params.id;
  const from = req.query.from as string | undefined;
  const maxDays = req.query.maxDays ? parseInt(req.query.maxDays as string, 10) : 365;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('centuries')) return res.status(404).json({ error: 'Century not found' });
    const c = getCenturyByIdDB(centuryId) as any | undefined;
    if (!c) return res.status(404).json({ error: 'Century not found' });
    const date = getNextUnassignedDateDB(centuryId, from, maxDays);
    if (!date) return res.status(404).json({ error: 'No unassigned date found' });
    return res.json({ date });
  } catch (e) {
    console.error('next-unassigned failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /centuries/{id}/assignments/{date}:
 *   get:
 *     summary: Get assignments for a century on a specific date
 *     tags: ["Centuries"]
 *     operationId: getCenturyAssignmentsOnDate
 *     description: |
 *       Return the assignments for the specified century on a given date.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *         description: Date in YYYY-MM-DD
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
 *         description: Century not found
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
router.get('/:id/assignments/:date', requireAuth, (req, res) => {
  const centuryId = req.params.id;
  const dateStr = req.params.date as string | undefined;
  const requestingUser = (req as any).user;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('centuries')) return res.status(404).json({ error: 'Century not found' });
    const c = getCenturyByIdDB(centuryId) as any | undefined;
    if (!c) return res.status(404).json({ error: 'Century not found' });
    const isPrefect = requestingUser && requestingUser.roleId === 'PREFECT';
    const isCenturion = requestingUser && requestingUser.roleId === 'CENTURION';
    const isOwnCentury = isCenturion && requestingUser.centuryId === centuryId;
    let pilusCohortId: string | null = null;
    if (isCenturion) {
      const coh = getCohortByCenturyIdDB(requestingUser.centuryId) as any | undefined;
      if (coh && coh.id) pilusCohortId = coh.id;
    }
    const includeCohortMembers = !!(isPrefect || (pilusCohortId && isOwnCentury));

    const rows = getAssignmentsForCenturyOnDateDB(centuryId, dateStr, includeCohortMembers);
    if (rows === null) return res.status(500).json({ error: 'Database error' });
    const enriched = enrichAssignmentsDB(rows);
    if (enriched === null) return res.status(500).json({ error: 'Database error' });
    return res.json(enriched);
  } catch (e) {
    console.error('century assignments lookup failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /centuries/{id}/assignments/{date}:
 *   delete:
 *     summary: Delete all assignments for a century on a specific date
 *     tags: ["Centuries"]
 *     operationId: deleteCenturyAssignmentsOnDate
 *     description: |
 *       Cancel (delete) any assignments for a century on a specific date.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *         description: Date in YYYY-MM-DD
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
router.delete('/:id/assignments/:date', requireAuth, (req, res) => {
  const centuryId = req.params.id;
  const dateStr = req.params.date as string | undefined;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('assignments')) return res.status(404).json({ error: 'No assignments table' });
    const deleted = deleteAssignmentsForCenturyOnDateDB(centuryId, dateStr);
    if (deleted === null) return res.status(500).json({ error: 'Database error' });
    return res.json({ success: true });
  } catch (e) {
    console.error('cancel century assignments failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /centuries/{id}/cohort:
 *   get:
 *     summary: Get cohort for which the century is the pilus prior
 *     tags: ["Centuries"]
 *     operationId: getCenturyCohort
 *     description: |
 *       Return the cohort (if any) where the given century is the "prior"
 *       (pilus prior's century). Returns `null` when none exists.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Cohort or null
 *       500:
 *         description: Database error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id/cohort', (req, res) => {
  const centuryId = req.params.id;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('cohorts')) return res.json(null);
    const row = getCohortByCenturyIdDB(centuryId);
    return res.json(row || null);
  } catch (e) {
    console.error('century cohort lookup failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /centuries:
 *   get:
 *     summary: List all centuries
 *     tags: ["Centuries"]
 *     operationId: listCenturies
 *     description: |
 *       Return all century rows. Each item contains an `id` and `name` and
 *       may include `cohortId` when the century is the pilus prior for a
 *       cohort.
 *     responses:
 *       200:
 *         description: A list of centuries
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Century'
 *       500:
 *         description: Database unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', (req, res) => {
  const dbRes = getCenturiesDB();
  if (dbRes === null) return res.status(500).json({ error: 'Database unavailable' });
  return res.json(dbRes);
});

// compat path: /centuries/contubernia/:id -> forward to contubernium lookup
/**
 * @swagger
 * /centuries/contubernia/{id}:
 *   get:
 *     summary: Get contubernium details by id (compat)
 *     tags: ["Centuries"]
 *     operationId: getContuberniumById
 *     description: |
 *       Compatibility path that returns the contubernium (squad) record
 *       identified by `id`.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Contubernium details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Contubernium'
 *       404:
 *         description: Not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/contubernia/:id', (req, res) => {
  const id = req.params.id;
  const dbRes = getContuberniumByIdDB(id);
  if (dbRes === null) return res.status(404).json({ error: 'Not found' });
  return res.json(dbRes);
});

export default router;
