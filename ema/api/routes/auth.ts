/**
 * Authentication route handlers.
 *
 * Exposes simple token-based login used by the demo/mobile client.
 * JSDoc `@swagger` blocks provide OpenAPI spec entries.
 *
 * @packageDocumentation
 */

import express from 'express';
import { findUserByIdDB } from '../libraries/dbHelpers';

const router = express.Router();

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login with userid — receive token and user object
 *     tags: ["Authentication"]
 *     operationId: login
 *     description: |
 *       Authenticate a user by `userid`. Provide JSON `{ "userid": "<id>" }`.
 *       On success returns an object `{ token, user }` where `token` is
 *       to be sent as `Authorization: Bearer token-<userid>` for subsequent
 *       requests. Returns 404 if the userid is not found.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userid:
 *                 type: string
 *     responses:
 *       200:
 *         description: User object with token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Invalid userid
 *       404:
 *         description: User not found
 */
router.post('/login', (req, res) => {
  const { userid } = req.body || {};
  if (!userid || typeof userid !== 'string' || userid.trim() === '') {
    return res.status(400).json({ error: 'Please enter a valid userid' });
  }
  try {
    const user = findUserByIdDB(userid);
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ token: `token-${user.id}`, user });
  } catch (e) {
    console.error('Login DB error', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

export default router;
