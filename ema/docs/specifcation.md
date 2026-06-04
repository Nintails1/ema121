# Isca Augusta — Duty Roster Specification

Note. Original source was Copilot, edited by Autumn. December 2025. Updated February 2026 to reflect the implemented system.

This document specifies a mobile app and RESTful web service to support duty rostering for the Isca Augusta legion. The setting is a fantasy/educational scenario that models a Roman legion using modern mobile technology.

## Technology

- TypeScript
- TypeDoc (code documentation generation)
- Swagger / OpenAPI (API documentation via swagger-jsdoc and swagger-ui-express)
- Jest tests (with jest-expo for React Native)
- Mobile: React Native (running on react-native-web via Vite)
- REST API: Express.js
- Database: SQLite (via better-sqlite3)

## Scenario setup

### 1. Organisation of the legion

#### Layout

- Principia (Headquarters): command and administration
- Barracks blocks: each housed a contubernium (8 soldiers) in small rooms with a shared courtyard
- Granaries, workshops, stables: supplies and equipment

#### Hierarchy

- Contubernium (8 men)
- Century (≈ 80 men)
- Cohort (≈ 480 men, led by the pilus prior — the centurion of the senior century)
- Legion (≈ 5,000 men)

#### Storage

Each contubernium had a chest for weapons and personal gear; communal areas stored larger equipment.

### 2. Duty Rosters

Guard duty is rotated among centuries to watch gates, walls, and key points. Major guarded areas include:

1. Gates
   - Porta Praetoria (main gate facing the enemy)
   - Porta Decumana (rear gate)
   - Two lateral gates (east and west)
2. Perimeter defenses
   - Walls and ramparts: patrols along curtain walls
   - Corner and interval towers: observation and signaling
3. Headquarters (Principia)
   - Aedes (shrine for the legion's standards)
   - Treasury
   - Senior officers' offices (most secure internal locations)
4. Praetorium (commander's residence)
5. Granaries (Horrea)
6. Armories and workshops
7. Prison and guardhouse
8. Bathhouse and latrines (monitored for security and order)

Other duties:

- Fatigue duties (tasks): digging, repairs, road maintenance
- Special assignments (tasks): escorting officers, messenger duties, workshop work
- Rotation system: duties assigned daily and rotated between centuries; watches divide the day into time slots

### 3. Scheduling principles

- Fortress-wide schedule coordinated by senior officers (tribunes and the camp prefect)
- The duty rotation determines which century has which duty on a given day; this is computed algorithmically from a position-ordered duty list and an epoch date
- Centurions manage the watch-level roster for their century, assigning contubernia or individual legionaries to watches within the day
- Pilus prior centurions can additionally view and manage assignments across their cohort
- Predictability: the rotation is deterministic so duties can be known in advance

### 4. Discipline & accountability

- Regular inspections (barracks, equipment)
- Punishments for missed duties or negligence
- Rewards (extra rations, privileges) for exemplary service

## System goals (MVP)

- Prefect: log in and manage the duty rotation order (reorder duties that rotate between centuries)
- Centurion: log in and assign watches within the day to contubernia, individual legionaries, or (if pilus prior) whole centuries or cohorts
- Legionaries: log in to view personal upcoming schedule on a calendar
- Mobile-first, lightweight, online data access as needed

## Roles & permissions

- Prefect
  - Modify duty rotation order (swap, reorder, create, update, delete duties)

- Centurion
  - Create assignments for their own century (assign duty or task to a watch for a contubernium, user, century, or cohort)
  - Delete assignments
  - View roster overview with conflict detection
  - If pilus prior: view cross-century cohort assignments

- Legionary
  - View personal duty schedule on a calendar (read-only)

Authentication is by userid only for development simplicity; roles are stored with the user profile as `roleId`.

---

## Core features

1. Authentication (basic)
   - Login screen with userid text input (no password)
   - Server returns `{ token, user }` where token is `token-<userid>`
   - Role-based conditional rendering (no navigation library):
     - Prefect → Duty rotation management
     - Centurion → Roster management
     - Legionary → Personal calendar

2. Database
   - SQLite database preloaded with:
     - Users (with roles: PREFECT, CENTURION, LEGIONARY)
     - Centuries and their centurions
     - Cohorts (with pilus prior century link)
     - Contubernia belonging to centuries
     - Duties (rotation items with position ordering)
     - Watches (named time slots with startHour/endHour)
     - Tasks (ad-hoc assignments like kit maintenance, training)
     - Sample assignments

3. Roster management (Centurion)
   - Date selector: navigate day-by-day (cannot go before today)
   - Shows the century's duty for the selected date (computed from rotation)
   - "Next unassigned →" button: finds the next date with no assigned watches
   - Watch panels: displays current assignments per watch for the selected date
   - Assignment form: create assignment by selecting a watch, an assignee (contubernium, legionary, century, or cohort), and either the rotation duty or an ad-hoc task
   - Delete assignments
   - Overlap detection: server rejects conflicting assignments (409 Conflict) checking across all assignee types
   - Cohort panel (pilus prior only): shows assignments from other centuries in the same cohort

4. My schedule (Legionary)
   - Calendar widget showing assignments
   - Date navigation: tap a day or change month to view that date's assignments
   - Loads assignments across a 93-day window (−31 to +62 days from selected date)
   - Watch panel: read-only view of assignments for the selected date

5. Duty management (Prefect)
   - Lists all duties with their position (rotation order)
   - Move Up / Move Down buttons to reorder adjacent duties
   - Select + Swap: pick any two duties and swap their positions
   - Shows which century is assigned each duty today

## Data model (TypeScript)

The following interfaces are defined in `reactnative/libraries/Types.ts` and reflect what is stored in the database and exchanged via the API:

```ts
type ID = string;

type Role = 'PREFECT' | 'CENTURION' | 'LEGIONARY';

interface User {
  id: ID;
  name: string;
  roleId: Role;
  centuryId: ID;
  contuberniumId?: ID; // for legionaries
}

interface Century {
  id: ID;
  name: string;       // e.g., "1st Century"
  centurionId?: ID;
  cohortId?: ID;       // set when century is pilus prior for a cohort
}

interface Cohort {
  id: ID;
  name: string;
  centuryId: ID;       // the pilus prior's century
}

interface Contubernium {
  id: ID;
  name: string;        // e.g., "Tent 3"
  centuryId?: ID;
}

interface Duty {
  id: ID;
  name: string;        // e.g., "Porta Praetoria"
  position?: number;   // rotation order
}

interface Watch {
  id: ID;
  name: string;        // e.g., "Vigilia Prima"
  startHour: string;   // e.g., "18:00"
  endHour: string;     // e.g., "21:00"
}

interface Task {
  id: ID;
  name: string;        // e.g., "Kit maintenance"
  scale?: string;      // assignment granularity hint
}

interface Assignment {
  id: ID;
  date?: string;           // ISO date (YYYY-MM-DD)
  watchId?: string;        // which watch (time slot)
  dutyId?: string;         // rotation duty (mutually exclusive with taskId)
  taskId?: string;         // ad-hoc task (mutually exclusive with dutyId)
  // Exactly one assignee field is set:
  userId?: string;
  contuberniumId?: string;
  centuryId?: string;
  cohortId?: string;
  // Enriched fields (added by server for display):
  assigneeUserName?: string;
  assigneeContuberniumName?: string;
  assigneeCenturyName?: string;
  assigneeCohortName?: string;
  label?: string;
  assigneeLabel?: string;
  watchLabel?: string;
  originCenturyId?: string;
}

// Metadata bundle returned by the app's refreshMetadata function
interface RosterForCentury {
  contubernia: Contubernium[];
  centuries: Century[];
  users: User[];
  tasks: Task[];
  watches?: Watch[];
  cohort?: Cohort | null;
}
```

### Key design differences from original spec

- **No separate DutyType / RosterRotation / RosterAssignment entities**: the implementation uses a single `duties` table with a `position` column. The rotation is computed algorithmically (epoch-based modular arithmetic) rather than stored as linked-list records.
- **Assignments use `date` + `watchId`** instead of `start`/`end` datetimes — watches define the time slots.
- **Four assignee scales**: assignments can target a userId, contuberniumId, centuryId, or cohortId (not just contubernium).
- **Tasks vs Duties**: assignments carry either a `dutyId` (from the rotation) or a `taskId` (ad-hoc), not both.
- **User.roleId** (not `role`): the field is named `roleId` in the database and API.

## Database tables

| Table | Columns |
|---|---|
| **users** | id, name, roleId, centuryId, contuberniumId |
| **centuries** | id, name, centurionId, cohortId |
| **cohorts** | id, name, centuryId |
| **contubernia** | id, name, centuryId |
| **duties** | id, name, position |
| **watches** | id, name, startHour, endHour |
| **tasks** | id, name, scale |
| **assignments** | id, date, watchId, dutyId, taskId, userId, contuberniumId, centuryId, cohortId |

## Screens

### Login (all roles)

- Text input for userid (no password)
- Calls `POST /auth/login` — on success, routes to the appropriate role view
- Sign-out button returns to login

### Centurion

1. **Date selector** — day-by-day navigation (cannot go before today)
2. **Duty display** — shows the century's rotation duty for the selected date
3. **"Next unassigned →"** — jumps to the next date with no assignments
4. **Watch panels** — lists current assignments per watch; each can be deleted
5. **Assignment form** — create assignment:
   - Select a watch
   - Select assignee (contubernium, legionary, century, or cohort from filtered lists)
   - Select duty (from rotation) or task (ad-hoc)
   - Save (server validates overlaps)
6. **Cohort panel** (pilus prior only) — cross-century view of assignments in the cohort

### Legionary

1. **Calendar** — monthly calendar 
2. **Watch panel** — read-only list of assignments for the tapped date
3. Loads a 93-day window of assignments centred on the current view

### Prefect

1. **Duty rotation list** — all duties ordered by position
2. **Move Up / Move Down** — swap adjacent duties to reorder
3. **Swap** — select any two duties and swap their positions
4. **Today's assignments** — shows which century has each duty today

## API (REST)

Base URL: `http://localhost:3001/`

### Authentication

```
POST   /auth/login                              -> { token, user }
```
Body: `{ "userid": "<id>" }`. Returns bearer token as `token-<userid>`.

### Assignments

```
POST   /assignments                              -> Assignment (201)
GET    /assignments?contuberniumId=...            -> Assignment[]
GET    /assignments?userId=...                    -> Assignment[]
DELETE /assignments/:id                           -> { success: true }
```

- `POST` requires auth (CENTURION or PREFECT). Body must include `date`, `watchId`, exactly one assignee field, and either `dutyId` or `taskId`. Returns 409 on overlap.
- `DELETE` requires auth. Cohort-level assignments can only be deleted by the pilus prior.

### Centuries

```
GET    /centuries                                 -> Century[]
GET    /centuries/:id/roster                      -> Assignment[] (enriched, next 7 days)
GET    /centuries/:id/contubernia                  -> Contubernium[]
GET    /centuries/:id/duty/:date                   -> { duty: Duty }
GET    /centuries/:id/assignments/:date            -> Assignment[] (enriched)
DELETE /centuries/:id/assignments/:date            -> { success: true }
GET    /centuries/:id/next-unassigned?from=&maxDays= -> { date: "YYYY-MM-DD" }
GET    /centuries/:id/cohort                        -> Cohort | null
GET    /centuries/duties/:date                      -> [{ dutyId, centuryId, ... }]
GET    /centuries/contubernia/:id                   -> Contubernium (compat)
```

### Duties

```
GET    /duties                                    -> Duty[]
GET    /duties/:id                                -> Duty
POST   /duties                                    -> Duty (201, PREFECT only)
PUT    /duties/:id                                -> Duty (PREFECT only, update name/position)
DELETE /duties/:id                                -> { success: true } (PREFECT only)
PUT    /duties/:id/swap/:otherId                  -> { success: true } (PREFECT only)
```

### Users

```
GET    /users?centuryId=...                       -> User[]
GET    /users/:id/assignments?from=&days=          -> Assignment[] (enriched)
```

### Miscellaneous

```
GET    /tasks                                     -> Task[]
GET    /watches                                   -> Watch[]
GET    /contubernium/:id                          -> Contubernium (compat)
GET    /database                                  -> HTML database browser (dev only)
```

### Overlap checking (server-side)

When creating an assignment (`POST /assignments`), the server checks existing assignments for the same `date` + `watchId`. It resolves assignee relationships across all four levels (user → contubernium → century → cohort) and returns `409 Conflict` if any overlap is detected. For example:

- Assigning a contubernium when a member of that contubernium is already assigned individually
- Assigning a century when a contubernium within that century is already assigned
- Assigning a cohort when a century within that cohort has an existing assignment

### Swagger / OpenAPI

- Swagger UI available at `/api-docs/`
- Raw OpenAPI spec at `/swagger.json`
- All route handlers are annotated with `@swagger` JSDoc blocks

