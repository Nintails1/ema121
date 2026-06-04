"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var better_sqlite3_1 = require("better-sqlite3");
var fs = require("fs");
var path = require("path");
/**
 * dbBuild.ts
 *
 * Creates an initial SQLite database under `api/db/ema.db` with example
 * data matching the Isca Augusta Duty Roster specification.
 *
 * Run with:
 *   npx ts-node scripts/dbBuild.ts
 */
// output DB path can be overridden for test isolation by setting EMA_DB_PATH
var defaultOutDir = path.resolve(__dirname, '..', 'db');
if (!fs.existsSync(defaultOutDir))
    fs.mkdirSync(defaultOutDir, { recursive: true });
var dbFile1 = path.join(defaultOutDir, 'ema.db');
if (process.env.EMA_DB_PATH && process.env.EMA_DB_PATH.trim() !== '') {
    dbFile1 = path.resolve(process.env.EMA_DB_PATH);
    var parent_1 = path.dirname(dbFile1);
    if (!fs.existsSync(parent_1))
        fs.mkdirSync(parent_1, { recursive: true });
}
for (var _i = 0, _a = [dbFile1]; _i < _a.length; _i++) {
    var f = _a[_i];
    if (fs.existsSync(f)) {
        console.log('Removing existing DB at', f);
        try {
            fs.unlinkSync(f);
        }
        catch (e) {
            console.warn('Could not remove existing DB at', f, e);
        }
    }
}
var db = new better_sqlite3_1.default(dbFile1);
function exec(sql) {
    db.exec(sql);
}
// a function to generate latin names for the legionaries
function latinName() {
    var praenomina = [
        'Gaius', 'Lucius', 'Marcus', 'Titus', 'Publius', 'Quintus', 'Sextus', 'Aulus', 'Decimus', 'Numerius',
        'Appius', 'Manius', 'Spurius', 'Servius', 'Tiberius', 'Vibius', 'Faustus', 'Paullus', 'Postumus', 'Caeso',
        'Agrippa', 'Hostus', 'Otho', 'Volesus', 'Statius', 'Flavus', 'Avitus', 'Gnaeus', 'Remus', 'Albinus',
        'Firmus', 'Caius', 'Sertor', 'Lucanus', 'Marcellus', 'Nero', 'Sisenna', 'Octavianus', 'Annius', 'Crispus',
        'Didius', 'Egnatius', 'Gratus', 'Herius', 'Junius', 'Laelius', 'Mamilus', 'Nerva', 'Piso', 'Quinctius'
    ];
    var nomina = [
        'Julius', 'Cornelius', 'Claudius', 'Fabius', 'Aemilius', 'Valerius', 'Tullius', 'Sergius', 'Cassius', 'Antonius',
        'Flavius', 'Aurelius', 'Octavius', 'Marcius', 'Calpurnius', 'Domitius', 'Licinius', 'Porcius', 'Manlius', 'Terentius',
        'Pompeius', 'Sulpicius', 'Curtius', 'Livinius', 'Rutilius', 'Vettius', 'Pomponius', 'Annius', 'Helvius', 'Horatius',
        'Metellus', 'Nonius', 'Oppius', 'Papirius', 'Plautius', 'Quinctius', 'Rubellius', 'Salvius', 'Sestius', 'Statius',
        'Trebonius', 'Vibius', 'Vergilius', 'Ulpius', 'Bestia', 'Capito', 'Decianus', 'Furius', 'Geminus', 'Celsus'
    ];
    var cognomina = [
        'Maximus', 'Longus', 'Magnus', 'Rufus', 'Niger', 'Afer', 'Cato', 'Severus', 'Crispus', 'Flaccus',
        'Felix', 'Priscus', 'Paulus', 'Victor', 'Fortis', 'Strabo', 'Scaeva', 'Gallus', 'Vitus', 'Luscus',
        'Senex', 'Balbus', 'Rufinus', 'Silvanus', 'Marcellus', 'Cornutus', 'Sulla', 'Scipio', 'Bellator', 'Justus',
        'Moderatus', 'Pulcher', 'Tertius', 'Quartus', 'Primus', 'Aquilinus', 'Brutus', 'Vindex', 'Regulus', 'Dives',
        'Firmus', 'Honorius', 'Laevus', 'Macer', 'Valens', 'Nobilior', 'Aventinus', 'Urbanus', 'Sabinus', 'Nemesianus'
    ];
    var p = praenomina[Math.floor(Math.random() * praenomina.length)];
    var n = nomina[Math.floor(Math.random() * nomina.length)];
    var c = cognomina[Math.floor(Math.random() * cognomina.length)];
    return "".concat(p, " ").concat(n, " ").concat(c);
}
// create the schema
var sqlPath = path.resolve(__dirname, 'dbBuild.sql');
var createSQL = fs.readFileSync(sqlPath, 'utf8');
exec(createSQL);
// Populate the full legion: cohorts -> centuries -> contubernia -> legionaries
var insert = db.prepare("INSERT INTO users (id,name,roleId,centuryId,contuberniumId) VALUES (?,?,?,?,?)");
// There is only 1 prefect of the legion
insert.run('u-prefect', latinName(), 'PREFECT', null, null);
// The remaining structure is as follows:
// - Contubernium (8 men) led by a decanus
// - Century (≈ 80 men) led by a centurion
// - Cohort (≈ 480 men) led by a pilus prior
// - Legion (≈ 5,000 men) led by the prefect
var insCent = db.prepare("INSERT INTO centuries (id,name,centurionId,cohortId) VALUES (?,?,?,?)");
var insCont = db.prepare("INSERT INTO contubernia (id,centuryId,name,decanusId) VALUES (?,?,?,?)");
var insCohort = db.prepare("INSERT INTO cohorts (id,name,centuryId) VALUES (?,?,?)");
var updCent = db.prepare("UPDATE users SET centuryId = ? WHERE id = ?");
var updCont = db.prepare("UPDATE contubernia SET decanusId = ? WHERE id = ?");
var COHORTS = 10;
var CENTURIES_PER_COHORT = 6; // 6 centuries per cohort -> 60 centuries total
var CONT_PER_CENT = 10; // 10 contubernia per century -> 80 men (10 * 8)
var SOLDIERS_PER_CONT = 8; // 8 men per contubernium
for (var cohort = 1; cohort <= COHORTS; cohort++) {
    var cohortId = "cohort-".concat(cohort);
    // create the cohort row first with no prior century set; we'll update it after creating centuries
    insCohort.run(cohortId, "Cohort ".concat(cohort), null);
    for (var cent = 1; cent <= CENTURIES_PER_COHORT; cent++) {
        console.log("Creating cohort ".concat(cohort, " century ").concat(cent, " of ").concat(COHORTS));
        var centuryNum = (cohort - 1) * CENTURIES_PER_COHORT + cent; // 1..60
        var centuryId = "c-".concat(centuryNum);
        // create centurion for this century
        var centUserId = "u-centurion-".concat(centuryNum);
        insert.run(centUserId, latinName(), 'CENTURION', null, null);
        // create century and associate with cohort
        insCent.run(centuryId, "Century ".concat(centuryNum), centUserId, cohortId);
        //update centuryId for centurion
        updCent.run(centuryId, centUserId);
        // create contubernia and legionaries for this century
        for (var ct = 1; ct <= CONT_PER_CENT; ct++) {
            var contId = "ct-".concat(centuryNum, "-").concat(ct);
            insCont.run(contId, centuryId, "Tent ".concat(ct), null);
            for (var s = 1; s <= SOLDIERS_PER_CONT; s++) {
                var uid = "u-leg-".concat(centuryNum, "-").concat(ct, "-").concat(s);
                insert.run(uid, latinName(), 'LEGIONARY', centuryId, contId);
                // assign decanus for the contubernium
                if (s === 1) {
                    updCont.run(uid, contId);
                }
            }
        }
    }
    // Update the cohort to set the pilus prior (the first century of the cohort)
    var priorCenturyId = "c-".concat((cohort - 1) * CENTURIES_PER_COHORT + 1);
    db.prepare('UPDATE cohorts SET centuryId = ? WHERE id = ?').run(priorCenturyId, cohortId);
}
// Set up the duties
var insD = db.prepare("INSERT INTO duties (id,name,position) VALUES (?,?,?)");
insD.run('duty-1', 'Porta Praetoria (main gate)', 1);
insD.run('duty-2', 'Porta Decumana (rear gate)', 2);
insD.run('duty-3', 'Lateral Gate (east)', 3);
insD.run('duty-4', 'Lateral Gate (west)', 4);
insD.run('duty-5', 'Wall patrol (curtain walls)', 5);
insD.run('duty-6', 'Tower patrol (observation & signaling)', 6);
insD.run('duty-7', 'Principia - Aedes (shrine)', 7);
insD.run('duty-8', 'Principia - Treasury', 8);
insD.run('duty-9', 'Principia - Officers offices', 9);
insD.run('duty-10', 'Praetorium (commander residence)', 10);
insD.run('duty-11', 'Granaries (Horrea)', 11);
insD.run('duty-12', 'Armory & workshops', 12);
insD.run('duty-13', 'Prison & guardhouse', 13);
insD.run('duty-14', 'Bathhouse & latrines', 14);
// Set up the tasks
var insTask = db.prepare("INSERT INTO tasks (id,name,description,scale) VALUES (?,?,?,?)");
insTask.run('task-1', 'Clean latrines', 'Ensure all latrines are cleaned and sanitized.', 'contubernium');
insTask.run('task-2', 'Drill practice', 'Conduct formation and combat drills with assigned century.', 'century');
insTask.run('task-3', 'Equipment maintenance', 'Inspect and maintain weapons and armor.', 'contubernium');
insTask.run('task-4', 'Wall inspection', 'Inspect the walls and report any damages.', 'century');
insTask.run('task-5', 'Escort', 'Escort VIP', 'contubernium');
insTask.run('task-6', 'Granary inventory', 'Check stock levels in the granaries.', 'century');
insTask.run('task-7', 'Armory check', 'Ensure all armory items are accounted for.', 'century');
insTask.run('task-8', 'Prisoner supervision', 'Oversee prisoners in the guardhouse.', 'contubernium');
insTask.run('task-9', 'Bathhouse upkeep', 'Maintain cleanliness of the bathhouse.', 'contubernium');
insTask.run('task-10', 'Manoeuvers', 'Conduct a miltary manover with your cohort.', 'cohort');
insTask.run('task-11', 'Assist centurion', 'Provide assistance to centurion as needed.', 'legionary');
insTask.run('task-12', 'Message courier', 'Deliver an important message to the nearby outpost.', 'legionary');
db.close();
console.log('Database created at', dbFile1);
