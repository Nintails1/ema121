/**
 * Route handlers for duties/rotation endpoints.
 *
 * Contains endpoints for listing, creating, updating and swapping duties.
 * Annotated with `@swagger` blocks for OpenAPI generation.
 *
 * @packageDocumentation
 */

import express from 'express';
import { requireAuth, requireRoles } from '../middleware/auth';
import { db, dbHasTable, getDutyByIdDB, swapDutiesDB, getAllDutiesDB, createDutyDB, updateDutyDB, deleteDutyDB } from '../libraries/dbHelpers';

const router = express.Router();

/**
 * @swagger
 * /duties/{id}/swap/{otherId}:
 *   put:
 *     summary: Swap two duties in the rotation
 *     tags: ["Duties"]
 *     operationId: swapDuties
 *     description: |
 *       Swap the positions of two duty rotation items identified by `id`
 *       and `otherId`. Requires `PREFECT` role.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: otherId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Rotation after swap
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *       404:
 *         description: Duty not found or cannot swap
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
router.put('/:id/swap/:otherId', requireAuth, requireRoles('PREFECT'), (req, res) => {
  const { id, otherId } = req.params;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    const swapped = swapDutiesDB(id, otherId);
    if (swapped) return res.json({ success: true });
    return res.status(404).json({ error: 'Duty not found or cannot swap' });
  } catch (e) {
    console.error('DB swap failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /duties/{id}:
 *   get:
 *     summary: Get duty details by id
 *     tags: ["Duties"]
 *     operationId: getDutyById
 *     description: |
 *       Return the duty rotation item for the provided `id`.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Duty details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Duty'
 *       404:
 *         description: Not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id', (req, res) => {
  const id = req.params.id;
  const dbRes = getDutyByIdDB(id);
  if (dbRes === null) return res.status(404).json({ error: 'Not found' });
  return res.json(dbRes);
});

/**
 * @swagger
 * /duties:
 *   get:
 *     summary: List all duty/rotation items
 *     tags: ["Duties"]
 *     operationId: listDuties
 *     description: |
 *       Return all duty/rotation items ordered by their `position`.
 *     responses:
 *       200:
 *         description: Array of duty items
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Duty'
 *       500:
 *         description: Database error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('duties')) return res.json([]);
    const rows = getAllDutiesDB();
    if (rows === null) return res.status(500).json({ error: 'Database error' });
    return res.json(rows);
  } catch (e) {
    console.error('DB list duties failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /duties:
 *   post:
 *     summary: Create a duty/rotation item
 *     tags: ["Duties"]
 *     operationId: createDuty
 *     description: |
 *       Create a new duty rotation item. Provide `name` (required) and
 *       optionally `id` to supply a specific identifier. Requires `PREFECT`.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: Created duty
 *       400:
 *         description: Missing fields
 */
router.post('/', requireAuth, requireRoles('PREFECT'), (req, res) => {
  const { id, name } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Missing name' });
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    const created = createDutyDB(name, id);
    if (!created) return res.status(500).json({ error: 'Database error' });
    return res.status(201).json(created);
  } catch (e) {
    console.error('DB create duty failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /duties/{id}:
 *   put:
 *     summary: Update a duty's name or position
 *     tags: ["Duties"]
 *     operationId: updateDuty
 *     description: |
 *       Update the properties of an existing duty (name and/or position).
 *       Requires `PREFECT` privileges.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               position:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Updated duty
 *       400:
 *         description: Nothing to update
 */
router.put('/:id', requireAuth, requireRoles('PREFECT'), (req, res) => {
  const id = req.params.id;
  const { name, position } = req.body || {};
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('duties')) return res.status(404).json({ error: 'Not found' });
    const updated = updateDutyDB(id, { name, position });
    if (!updated) return res.status(500).json({ error: 'Database error' });
    return res.json(updated);
  } catch (e) {
    console.error('DB update duty failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * @swagger
 * /duties/{id}:
 *   delete:
 *     summary: Delete a duty by id
 *     tags: ["Duties"]
 *     operationId: deleteDuty
 *     description: |
 *       Permanently delete the duty with the given `id`. Requires `PREFECT`.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Deleted successfully
 *       404:
 *         description: Not found
 */
router.delete('/:id', requireAuth, requireRoles('PREFECT'), (req, res) => {
  const id = req.params.id;
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('duties')) return res.status(404).json({ error: 'Not found' });
    const ok = deleteDutyDB(id);
    if (ok) return res.json({ success: true });
    return res.status(404).json({ error: 'Not found' });
  } catch (e) {
    console.error('DB delete duty failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

export default router;
