const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

// Run this test with Jest. It will invoke the TypeScript build script
// and assert the resulting database contains the expected counts.

test('dbBuild creates expected legion structure', () => {
  const scriptsDir = __dirname; // this file lives in scripts/
  const outDir = path.resolve(scriptsDir, '..', 'db');
  const dbFile = path.join(outDir, 'ema.db');

  // ensure a clean slate
  if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);

  // Run the build script (uses the scripts/ folder's relative paths)
  //execSync('npx ts-node dbBuild.ts', { cwd: scriptsDir, stdio: 'inherit' });

  expect(fs.existsSync(dbFile)).toBe(true);

  const db = new Database(dbFile, { readonly: true });

  const centuries = db.prepare('SELECT COUNT(*) AS c FROM centuries').get().c;
  const contubernia = db.prepare('SELECT COUNT(*) AS c FROM contubernia').get().c;
  const legionaries = db.prepare('SELECT COUNT(*) AS c FROM users WHERE role = "LEGIONARY"').get().c;
  const users = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const duties = db.prepare('SELECT COUNT(*) AS c FROM duties').get().c;
  const hasPorta = db.prepare("SELECT COUNT(*) AS c FROM duties WHERE name LIKE '%Porta Praetoria%';").get().c;

  expect(centuries).toBe(60);
  expect(contubernia).toBe(600);
  expect(legionaries).toBe(4800);
  // u-prefect + 60 centurions + 4800 legionaries = 4861
  expect(users).toBe(4861);
  expect(duties).toBe(14);
  expect(hasPorta).toBeGreaterThan(0);

  db.close();

  // keep the file for inspection; if you prefer cleanup uncomment next line
  // fs.unlinkSync(dbFile);
}, 20000);
