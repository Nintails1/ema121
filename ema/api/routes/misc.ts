/**
 * Miscellaneous route handlers (tasks, database viewer, status page).
 *
 * These endpoints are primarily for admin/development convenience and are
 * documented for Swagger UI. This module exports an Express `Router`.
 *
 * @packageDocumentation
 */

import express from 'express';
import { db, dbHasTable, getAllTasksDB, getContuberniumByIdDB } from '../libraries/dbHelpers';
import { getLogs } from '../libraries/logs';

const router = express.Router();

/**
 * @swagger
 * /tasks:
 *   get:
 *     summary: List all tasks available for assignment
 *     tags: ["Tasks"]
 *     operationId: listTasks
 *     description: |
 *       Return the list of ad-hoc `Task` objects that can be assigned
 *       instead of a rotation duty.
 *     responses:
 *       200:
 *         description: Array of task items
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Task'
 *       500:
 *         description: Database error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/tasks', (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    if (!dbHasTable('tasks')) return res.json([]);
    const rows = getAllTasksDB();
    if (rows === null) return res.status(500).json({ error: 'Database error' });
    return res.json(rows);
  } catch (e) {
    console.error('DB list tasks failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

// Contubernium by id (compat)
/**
 * @swagger
 * /contubernium/{id}:
 *   get:
 *     summary: Get contubernium details by id (compat)
 *     tags: ["Centuries"]
 *     operationId: getContuberniumByIdCompat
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
router.get('/contubernium/:id', (req, res) => {
  const id = req.params.id;
  const dbRes = getContuberniumByIdDB(id as any);
  if (dbRes === null) return res.status(404).json({ error: 'Not found' });
  return res.json(dbRes);
});

/**
 * Simple database browser UI
 * Serves a minimal HTML page that lists tables and lets the user
 * inspect rows. This is intended for local/dev use only.
 */
router.get('/database', (req, res) => {
  if (!db) return res.status(500).send('Database unavailable');
  const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Database Viewer</title>
<style>body{font-family:system-ui,Segoe UI,Helvetica,Arial;margin:20px}table{border-collapse:collapse;width:100%;margin-top:10px}th,td{border:1px solid #ccc;padding:6px;text-align:left}select,button{margin-right:8px}</style>
</head>
<body>
<h1>Database Viewer</h1>
<p>Select a table to view up to 200 rows.</p>
  <div>
  <select id="tables"></select>
  <button id="refresh">Refresh</button>
  <button id="load">Load</button>
  <label style="margin-left:8px">Page size:
    <select id="pagesize"><option>10</option><option selected>50</option><option>100</option></select>
  </label>
</div>
<div id="meta" style="margin-top:10px"></div>
<div style="margin-top:6px">
  <button id="prev">Prev</button>
  <button id="next">Next</button>
  <span id="pageinfo" style="margin-left:8px"></span>
</div>
<div id="rows"></div>
<script>
let offset = 0;
let limit = 50;
let total = 0;

async function fetchTables(){
  const res=await fetch('./database/tables');
  const t=await res.json();
  const sel=document.getElementById('tables');
  sel.innerHTML='';
  t.forEach(n=>{const o=document.createElement('option');o.value=n;o.textContent=n;sel.appendChild(o)});
}

async function loadPage(){
  const sel=document.getElementById('tables');
  if(!sel.value) return;
  const res=await fetch('./database/table/' + encodeURIComponent(sel.value) + '?limit=' + limit + '&offset=' + offset);
  if(!res.ok){ document.getElementById('rows').textContent = '(error loading)'; return }
  const data = await res.json();
  total = data.total || 0;
  const rowsEl = document.getElementById('rows');
  document.getElementById('meta').textContent = 'Rows on page: ' + data.rows.length;
  rowsEl.innerHTML='';
  if(data.rows.length===0){ rowsEl.textContent='(no rows)'; updatePageInfo(); return }
  const table=document.createElement('table');
  const cols=Object.keys(data.rows[0]);
  const thead=document.createElement('thead');
  const htr=document.createElement('tr'); cols.forEach(c=>{const th=document.createElement('th');th.textContent=c;htr.appendChild(th)}); thead.appendChild(htr); table.appendChild(thead);
  const tbody=document.createElement('tbody');
  data.rows.forEach(r=>{const tr=document.createElement('tr');cols.forEach(c=>{const td=document.createElement('td');td.textContent=String(r[c]);tr.appendChild(td)});tbody.appendChild(tr)});
  table.appendChild(tbody); rowsEl.appendChild(table);
  updatePageInfo();
}

function updatePageInfo(){
  const start = total===0 ? 0 : offset + 1;
  const end = Math.min(offset + limit, total);
  document.getElementById('pageinfo').textContent = 'Showing ' + start + '-' + end + ' of ' + total;
  document.getElementById('prev').disabled = offset === 0;
  document.getElementById('next').disabled = offset + limit >= total;
}

document.getElementById('refresh').onclick = fetchTables;
document.getElementById('load').onclick = async ()=>{ offset = 0; limit = Number(document.getElementById('pagesize').value); await loadPage(); };
document.getElementById('prev').onclick = async ()=>{ offset = Math.max(0, offset - limit); await loadPage(); };
document.getElementById('next').onclick = async ()=>{ offset = offset + limit; await loadPage(); };
document.getElementById('pagesize').onchange = (e)=>{ limit = Number(e.target.value); offset = 0; };

fetchTables();
</script>
</body></html>`;
  res.setHeader('Content-Type', 'text/html');
  return res.send(html);
});

/**
 * Index page showing service console output and helpful links.
 */
router.get('/index.html', (req, res) => {
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Isca Augusta - Status</title>
<style>body{font-family:system-ui,Segoe UI,Helvetica,Arial;margin:20px}pre{background:#111;color:#efe;padding:10px;overflow:auto;max-height:50vh}a{display:inline-block;margin-right:12px}</style>
</head><body>
<h1>Isca Augusta — Service Status</h1>
<div>
<a href="api-docs/">Swagger UI</a>
<a href="docs/">Documentation</a>
<a href="database">Database Browser</a>
</div>
<h2>Console output</h2>
<div><button id="refresh">Refresh</button> <label>Lines: <input id="limit" value="200" size="4"/></label></div>
<pre id="log">(loading...)</pre>
<script>
    async function load(){
      try{
        const lim = (document.getElementById("limit") || {}).value || '200';
        const r = await fetch('./logs.json?limit=' + encodeURIComponent(lim));
        if(!r.ok){ document.getElementById('log').textContent='(error: ' + r.status + ')'; return }
        const j = await r.json();
        const out = (Array.isArray(j) ? j : []).map(x => (x.ts || '') + ' [' + (x.level || '') + '] ' + (x.message || '')).join('\\n');
        document.getElementById('log').textContent = out || '(no logs)';
      }catch(e){ document.getElementById('log').textContent = '(error fetching logs) ' + (e && e.message ? e.message : String(e)); }
    }
    document.getElementById('refresh').onclick = load;
    try{ load(); setInterval(load,5000); }catch(e){ document.getElementById('log').textContent='(init error)'; }
    </script>
</body></html>`;
  res.setHeader('Content-Type', 'text/html');
  return res.send(html);
});

/**
 * Return recent console logs as JSON.
 */
router.get('/logs.json', (req, res) => {
  const limit = Number(req.query.limit) || 500;
  try {
    const logs = getLogs(limit);
    return res.json(logs);
  } catch (e) {
    console.error('failed to return logs', e);
    return res.status(500).json({ error: 'Unable to retrieve logs' });
  }
});

/**
 * Return list of tables in the opened SQLite DB.
 */
router.get('/database/tables', (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  try {
    const rows = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as { name: string }[];
    return res.json(rows.map(r => r.name));
  } catch (e) {
    console.error('list tables failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

/**
 * Return up to 200 rows from a named table. Table name is not parametrized
 * to avoid SQL injection — we validate the name against sqlite_master first.
 */
router.get('/database/table/:name', (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database unavailable' });
  const name = req.params.name;
  const limit = Number(req.query.limit) || 50;
  const offset = Number(req.query.offset) || 0;
  try {
    const ok = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ?").get(name) as any;
    if (!ok) return res.status(404).json({ error: 'Table not found' });
    const cntRow = db.prepare(`SELECT COUNT(*) as cnt FROM "${name}"`).get() as any;
    const total = cntRow ? cntRow.cnt : 0;
    const stmt = db.prepare(`SELECT * FROM "${name}" LIMIT ? OFFSET ?`);
    const rows = stmt.all(limit, offset);
    return res.json({ total, rows });
  } catch (e) {
    console.error('table fetch failed', e);
    return res.status(500).json({ error: 'Database error' });
  }
});

export default router;
