import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';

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
const defaultOutDir = path.resolve(__dirname, '..', 'db');
if (!fs.existsSync(defaultOutDir)) fs.mkdirSync(defaultOutDir, { recursive: true });
let dbFile1 = path.join(defaultOutDir, 'ema.db');
if (process.env.EMA_DB_PATH && process.env.EMA_DB_PATH.trim() !== '') {
  dbFile1 = path.resolve(process.env.EMA_DB_PATH);
  const parent = path.dirname(dbFile1);
  if (!fs.existsSync(parent)) fs.mkdirSync(parent, { recursive: true });
}

for (const f of [dbFile1]) {
	if (fs.existsSync(f)) {
		console.log('Removing existing DB at', f);
		try { fs.unlinkSync(f); } catch (e) { console.warn('Could not remove existing DB at', f, e); }
	}
}

const db = new Database(dbFile1);

function exec(sql: string) {
	db.exec(sql);
}

// a function to generate latin names for the legionaries
function latinName() {
	const praenomina = [
		'Gaius','Lucius','Marcus','Titus','Publius','Quintus','Sextus','Aulus','Decimus','Numerius',
		'Appius','Manius','Spurius','Servius','Tiberius','Vibius','Faustus','Paullus','Postumus','Caeso',
		'Agrippa','Hostus','Otho','Volesus','Statius','Flavus','Avitus','Gnaeus','Remus','Albinus',
		'Firmus','Caius','Sertor','Lucanus','Marcellus','Nero','Sisenna','Octavianus','Annius','Crispus',
		'Didius','Egnatius','Gratus','Herius','Junius','Laelius','Mamilus','Nerva','Piso','Quinctius'
	];

	const nomina = [
		'Julius','Cornelius','Claudius','Fabius','Aemilius','Valerius','Tullius','Sergius','Cassius','Antonius',
		'Flavius','Aurelius','Octavius','Marcius','Calpurnius','Domitius','Licinius','Porcius','Manlius','Terentius',
		'Pompeius','Sulpicius','Curtius','Livinius','Rutilius','Vettius','Pomponius','Annius','Helvius','Horatius',
		'Metellus','Nonius','Oppius','Papirius','Plautius','Quinctius','Rubellius','Salvius','Sestius','Statius',
		'Trebonius','Vibius','Vergilius','Ulpius','Bestia','Capito','Decianus','Furius','Geminus','Celsus'
	];

	const cognomina = [
		'Maximus','Longus','Magnus','Rufus','Niger','Afer','Cato','Severus','Crispus','Flaccus',
		'Felix','Priscus','Paulus','Victor','Fortis','Strabo','Scaeva','Gallus','Vitus','Luscus',
		'Senex','Balbus','Rufinus','Silvanus','Marcellus','Cornutus','Sulla','Scipio','Bellator','Justus',
		'Moderatus','Pulcher','Tertius','Quartus','Primus','Aquilinus','Brutus','Vindex','Regulus','Dives',
		'Firmus','Honorius','Laevus','Macer','Valens','Nobilior','Aventinus','Urbanus','Sabinus','Nemesianus'
	];
	const p = praenomina[Math.floor(Math.random() * praenomina.length)];
	const n = nomina[Math.floor(Math.random() * nomina.length)];
	const c = cognomina[Math.floor(Math.random() * cognomina.length)];
	return `${p} ${n} ${c}`;
}

// create the schema
const sqlPath = path.resolve(__dirname, 'dbBuild.sql');
const createSQL = fs.readFileSync(sqlPath, 'utf8');
exec(createSQL);


// Populate the full legion: cohorts -> centuries -> contubernia -> legionaries

const insert = db.prepare(`INSERT INTO users (id,name,roleId,centuryId,contuberniumId) VALUES (?,?,?,?,?)`);

// There is only 1 prefect of the legion
insert.run('u-prefect',latinName(),'PREFECT',null,null);

// The remaining structure is as follows:
// - Contubernium (8 men) led by a decanus
// - Century (≈ 80 men) led by a centurion
// - Cohort (≈ 480 men) led by a pilus prior
// - Legion (≈ 5,000 men) led by the prefect

const insCent = db.prepare(`INSERT INTO centuries (id,name,centurionId,cohortId) VALUES (?,?,?,?)`);
const insCont = db.prepare(`INSERT INTO contubernia (id,centuryId,name,decanusId) VALUES (?,?,?,?)`);
const insCohort = db.prepare(`INSERT INTO cohorts (id,name,centuryId) VALUES (?,?,?)`);
const updCent = db.prepare(`UPDATE users SET centuryId = ? WHERE id = ?`);
const updCont = db.prepare(`UPDATE contubernia SET decanusId = ? WHERE id = ?`);

const COHORTS = 10;
const CENTURIES_PER_COHORT = 6; // 6 centuries per cohort -> 60 centuries total
const CONT_PER_CENT = 10;       // 10 contubernia per century -> 80 men (10 * 8)
const SOLDIERS_PER_CONT = 8;    // 8 men per contubernium

for (let cohort = 1; cohort <= COHORTS; cohort++) {

	const cohortId = `cohort-${cohort}`;

	// create the cohort row first with no prior century set; we'll update it after creating centuries
	insCohort.run(cohortId, `Cohort ${cohort}`, null);

	for (let cent = 1; cent <= CENTURIES_PER_COHORT; cent++) {

		console.log(`Creating cohort ${cohort} century ${cent} of ${COHORTS}`);

		const centuryNum = (cohort - 1) * CENTURIES_PER_COHORT + cent; // 1..60
		const centuryId = `c-${centuryNum}`;

		// create centurion for this century
		const centUserId = `u-centurion-${centuryNum}`;
		insert.run(centUserId, latinName(), 'CENTURION', null, null);

		// create century and associate with cohort
		insCent.run(centuryId, `Century ${centuryNum}`, centUserId, cohortId);

		//update centuryId for centurion
		updCent.run(centuryId, centUserId);

		// create contubernia and legionaries for this century
		for (let ct = 1; ct <= CONT_PER_CENT; ct++) {
			const contId = `ct-${centuryNum}-${ct}`;
			insCont.run(contId, centuryId, `Tent ${ct}`, null);

			for (let s = 1; s <= SOLDIERS_PER_CONT; s++) {
				const uid = `u-leg-${centuryNum}-${ct}-${s}`;
				insert.run(uid, latinName(), 'LEGIONARY', centuryId, contId);
				// assign decanus for the contubernium
				if (s === 1) {
					updCont.run(uid, contId);
				}
			}
		}
	}

	// Update the cohort to set the pilus prior (the first century of the cohort)
	const priorCenturyId = `c-${(cohort - 1) * CENTURIES_PER_COHORT + 1}`;
	db.prepare('UPDATE cohorts SET centuryId = ? WHERE id = ?').run(priorCenturyId, cohortId);
}


// Set up the duties
const insD = db.prepare(`INSERT INTO duties (id,name,position) VALUES (?,?,?)`);
insD.run('duty-1','Porta Praetoria (main gate)',1);
insD.run('duty-2','Porta Decumana (rear gate)',2);
insD.run('duty-3','Lateral Gate (east)',3);
insD.run('duty-4','Lateral Gate (west)',4);
insD.run('duty-5','Wall patrol (curtain walls)',5);
insD.run('duty-6','Tower patrol (observation & signaling)',6);
insD.run('duty-7','Principia - Aedes (shrine)',7);
insD.run('duty-8','Principia - Treasury',8);
insD.run('duty-9','Principia - Officers offices',9);
insD.run('duty-10','Praetorium (commander residence)',10);
insD.run('duty-11','Granaries (Horrea)',11);
insD.run('duty-12','Armory & workshops',12);
insD.run('duty-13','Prison & guardhouse',13);
insD.run('duty-14','Bathhouse & latrines',14);

// Set up the tasks
const insTask = db.prepare(`INSERT INTO tasks (id,name,description,scale) VALUES (?,?,?,?)`);
insTask.run('task-1','Clean latrines','Ensure all latrines are cleaned and sanitized.','contubernium');
insTask.run('task-2','Drill practice','Conduct formation and combat drills with assigned century.','century');
insTask.run('task-3','Equipment maintenance','Inspect and maintain weapons and armor.','contubernium');
insTask.run('task-4','Wall inspection','Inspect the walls and report any damages.','century');
insTask.run('task-5','Escort','Escort VIP','contubernium');
insTask.run('task-6','Granary inventory','Check stock levels in the granaries.','century');
insTask.run('task-7','Armory check','Ensure all armory items are accounted for.','century');
insTask.run('task-8','Prisoner supervision','Oversee prisoners in the guardhouse.','contubernium');
insTask.run('task-9','Bathhouse upkeep','Maintain cleanliness of the bathhouse.','contubernium');
insTask.run('task-10','Manoeuvers','Conduct a miltary manover with your cohort.','cohort');
insTask.run('task-11','Assist centurion','Provide assistance to centurion as needed.','legionary');
insTask.run('task-12','Message courier','Deliver an important message to the nearby outpost.','legionary');

db.close();
console.log('Database created at', dbFile1);