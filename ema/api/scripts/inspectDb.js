const Database = require('better-sqlite3');

const db = new Database('db/ema.db');
const rows = db.prepare("SELECT name,type,sql FROM sqlite_master WHERE type IN ('table','index') ORDER BY type, name").all();
console.log(rows);

db.close();
