-- Enable enforcement of foreign key constraints in SQLite
PRAGMA foreign_keys = ON;

-- Lookup tables to avoid repeating allowed values; these define valid enums
CREATE TABLE roles (
	id TEXT PRIMARY KEY
);

CREATE TABLE scales (
	id TEXT PRIMARY KEY
);

-- Watches define named time periods with start/end hours (0-24), used for assignments
CREATE TABLE watches (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	startHour INTEGER NOT NULL,
	endHour INTEGER NOT NULL,
	CHECK (startHour >=0 AND startHour < 24 AND endHour >=0 AND endHour <= 24 AND (startHour <> endHour))
);

-- Seed allowed values for roles and scales so application can validate against them
INSERT INTO roles (id) VALUES ('PREFECT'),('CENTURION'),('LEGIONARY');
INSERT INTO scales (id) VALUES ('legionary'),('contubernium'),('century'),('cohort');

-- Predefined watch periods covering typical Roman watch/hour divisions
INSERT INTO watches (id,name,startHour,endHour) VALUES
	('w-1','Prima Vigilia (First Watch)',18,21),
	('w-2','Secunda Vigilia (Second Watch)',21,24),
	('w-3','Tertia Vigilia (Third Watch)',0,3),
	('w-4','Quarta Vigilia (Fourth Watch)',3,6),
	('r-1','Prima Hora (First Hour)',6,10),
	('r-2','Hora Sexta (Around noon)',10,14),
	('r-3','Hora Nona (Afternoon)',14,18);

-- Users table stores people; roleId references roles lookup.
-- centuryId and contuberniumId link a user to their unit and are nullable.
CREATE TABLE users (
	-- Passwords are not included prevent students accidently entering their OU password.
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	-- role must reference the roles lookup table
	roleId TEXT NOT NULL REFERENCES roles(id),
	centuryId TEXT,
	contuberniumId TEXT,
	FOREIGN KEY(centuryId) REFERENCES centuries(id) ON DELETE SET NULL,
	FOREIGN KEY(contuberniumId) REFERENCES contubernia(id) ON DELETE SET NULL
);

-- Cohorts are larger formations; optional reference to a "prior" century (e.g. pilus prior)
CREATE TABLE cohorts (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	-- century of the pilus prior
	centuryId TEXT,
	FOREIGN KEY(centuryId) REFERENCES centuries(id) ON DELETE SET NULL
);

-- Centuries represent command units; centurionId is required and must be a user with role CENTURION
CREATE TABLE centuries (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	centurionId TEXT NOT NULL,
	cohortId TEXT,
	FOREIGN KEY(centurionId) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY(cohortId) REFERENCES cohorts(id) ON DELETE SET NULL
);

-- Contubernia are tents/small squads attached to a century
CREATE TABLE contubernia (
	id TEXT PRIMARY KEY,
	centuryId TEXT,
	name TEXT NOT NULL,
	decanusId TEXT,
	FOREIGN KEY(centuryId) REFERENCES centuries(id) ON DELETE SET NULL,
	FOREIGN KEY(decanusId) REFERENCES users(id) ON DELETE SET NULL
);

-- Duties are fixed posts/locations with an ordering position for UI/presentation
CREATE TABLE duties (
	id TEXT PRIMARY KEY,
	name TEXT,
	position INTEGER
);

-- Ensure duty positions are unique so ordering is deterministic
CREATE UNIQUE INDEX uq_duties_position ON duties(position);

-- Tasks are repeatable work items; scale references the scales lookup to indicate scope
CREATE TABLE tasks (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	description TEXT,
	-- scale must reference the scales lookup table
	scale TEXT REFERENCES scales(id)
);

-- Assignments link a watch+date to either a duty OR a task and to exactly one assignee
CREATE TABLE assignments (
	id TEXT PRIMARY KEY,
	watchId TEXT NOT NULL,
	contuberniumId TEXT,
	dutyId TEXT,
	taskId TEXT,
	centuryId TEXT,
	userId TEXT,
	cohortId TEXT,
	date TEXT NOT NULL,
	FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY(contuberniumId) REFERENCES contubernia(id) ON DELETE CASCADE,
	FOREIGN KEY(dutyId) REFERENCES duties(id) ON DELETE CASCADE,
	FOREIGN KEY(taskId) REFERENCES tasks(id) ON DELETE CASCADE,
	FOREIGN KEY(centuryId) REFERENCES centuries(id) ON DELETE CASCADE,
	FOREIGN KEY(cohortId) REFERENCES cohorts(id) ON DELETE CASCADE,
	FOREIGN KEY(watchId) REFERENCES watches(id) ON DELETE CASCADE,
	-- exactly one of these two identifiers must be non-NULL to define the task or duty
	CHECK ((dutyId IS NULL) <> (taskId IS NULL)),
	-- exactly one of these four identifiers must be non-NULL to define who is doing the assignment
	CHECK (
		((userId IS NOT NULL) + (contuberniumId IS NOT NULL) + (centuryId IS NOT NULL) + (cohortId IS NOT NULL)) = 1
	),
    CHECK (
		-- basic format check: exactly 10 chars and digits where expected
		length(date) = 10
		AND date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
		-- ensure month between 01 and 12 and day between 01 and 31
		AND substr(date,6,2) BETWEEN '01' AND '12'
		AND substr(date,9,2) BETWEEN '01' AND '31'
		-- reasonable overall bounds for the date string
		AND date BETWEEN '0000-01-01' AND '2100-12-31'
	)
);


-- Ensure no double-booking of assignments for a century or contubernium on the same date and watch
-- It wont catch all possible conflicts (e.g., user assigned via century and also directly)
CREATE UNIQUE INDEX uq_assign_legionnaire_date_watch ON assignments (userId, date, watchId);
CREATE UNIQUE INDEX uq_assign_century_date_watch ON assignments (centuryId, date, watchId);
CREATE UNIQUE INDEX uq_assign_cont_date_watch ON assignments (contuberniumId, date, watchId);

-- Indexes to speed common queries by century/contubernium/date/watch
CREATE INDEX idx_cont_century ON contubernia(centuryId);
CREATE INDEX idx_users_century ON users(centuryId);
CREATE INDEX idx_duties_position ON duties(position);
-- Ensure each centurion user is assigned to at most one century
CREATE UNIQUE INDEX uq_centuries_centurionId ON centuries(centurionId);
