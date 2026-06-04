/**
 * Isca Augusta - Duty Roster API
 *
 * Service summary:
 *   Small Express-based REST API used by the EMA rostering mobile client.
 *   This repository arranges code into concise concerns so documentation
 *   (TypeDoc) and OpenAPI (swagger-jsdoc) can be generated from source.
 *
 * Key directories and responsibilities:
 *   - routes/        : Route modules (one file per resource). Each route
 *                     contains its handler and the OpenAPI JSDoc block.
 *   - middleware/    : Express middleware (auth helpers, role checks).
 *   - libraries/     : Database helpers (`dbHelpers`) and shared utilities.
 *   - api/           : Swagger/TypeDoc config and server entry for docs.
 *
 * How this file is organised:
 *   - sets up Express, CORS and JSON body parsing
 *   - initializes Swagger UI via `setupSwagger()` (scans `routes/`)
 *   - applies a lightweight global auth gate (exempts login and docs)
 *   - mounts routers from `routes/*` and exports the `app` instance
 *
 * Running locally (from `api`):
 *   npm install
 *   npm run build
 *   npm run dev
 *
 * Docs:
 *   - Swagger UI: /api-docs/
 *   - Raw spec:  /swagger.json
 * 
 * @packageDocumentation
 */

import express, { Request, Response } from 'express';
import { addLog } from './libraries/logs';
import usersRouter from './routes/users';
import miscRouter from './routes/misc';
import authRouter from './routes/auth';
import assignmentsRouter from './routes/assignments';
import dutiesRouter from './routes/duties';
import centuriesRouter from './routes/centuries';
import { requireAuth } from './middleware/auth';
import { db, dbHasTable, getRepresentativeUsersDB } from './libraries/dbHelpers';
import cors from 'cors';
import bodyParser from 'body-parser';
import { setupSwagger } from './swagger';
import * as fs from 'fs';
import * as path from 'path';

const app = express();
app.use(cors());
app.use(bodyParser.json());

console.log('Isca Augusta API starting up...');

const port = 3001;
let baseurl = process.env.JUPYTERHUB_SERVICE_PREFIX || '';
let app_path = 'http://localhost:' + port;
if (process.env.VSCODE_PROXY_URI) {
    const url = new URL(process.env.VSCODE_PROXY_URI);
    app_path = url.protocol + '//' + url.host;
    baseurl = baseurl + '/proxy/' + port;
}
app_path = app_path + baseurl;

// Swagger setup (include route files for JSDoc comments)
setupSwagger(app, app_path);

// Serve generated documentation (prefer project-level `docs/`, fall back to `api/docs/`)
try {
    const projectDocs = path.join(process.cwd(), 'docs');
    const apiDocs = path.join(process.cwd(), 'api', 'docs');
    let serveDocsPath: string | null = null;
    if (fs.existsSync(projectDocs)) serveDocsPath = projectDocs;
    else if (fs.existsSync(apiDocs)) serveDocsPath = apiDocs;
    if (serveDocsPath) {
        app.use('/docs', express.static(serveDocsPath));
        console.log('Serving docs from', serveDocsPath);
    } else {
        console.log('No docs directory found to serve at /docs');
    }
} catch (e) {
    console.warn('Docs static serve setup failed', e);
}

console.log(`Visit ${app_path} for info and service status`);

try {
    const rep = getRepresentativeUsersDB();
    if (!db) {
        console.log('Database unavailable; cannot list users');
    } else if (!dbHasTable('users')) {
        console.log('No users table in database');
    } else if (rep) {
        console.log('Representative users:');
        console.log(JSON.stringify(rep, null, 2));
    }
} catch (e) {
    console.error('Failed to list representative users on startup:', e);
}

// Global auth middleware: allow unauthenticated access to login, swagger, and local database viewer
app.use((req, res, next) => {
    if (
        req.path === '/auth/login' ||
        req.path === '/swagger.json' ||
        req.path.startsWith('/api-docs') ||
            req.path === '/index.html' ||
            req.path.endsWith('/logs.json') ||
        req.path.startsWith('/docs') ||
        req.path === '/database' ||
        req.path.startsWith('/database/') ||
        req.path === '/favicon.ico'
    ) return next();
    return requireAuth(req as any, res as any, next as any);
});

// Mount routers
app.use('/auth', authRouter);
app.use('/assignments', assignmentsRouter);
app.use('/duties', dutiesRouter);
app.use('/centuries', centuriesRouter);
app.use('/users', usersRouter);
app.use('/', miscRouter);

if (require.main === module) {
    app.listen(port, () => {
        console.log(`Isca Augusta API server listening on port ${port}`);
    });
}


export default app;