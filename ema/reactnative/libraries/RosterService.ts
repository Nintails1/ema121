/**
 * RosterService
 *
 * API client wrapper that centralizes HTTP calls used by the roster app. It
 * provides convenience functions for authentication, fetching metadata,
 * creating/deleting assignments, and other domain-specific endpoints.
 *
 * Usage:
 * - Import `RosterService` to call `login`, `createAssignment`, `getTasks`,
 *   `getWatches`, etc. The module maintains an internal `authToken` which is
 *   used to set `Authorization` headers for authenticated endpoints.
 *
 * Intent:
 * - Keep networking concerns isolated so UI components and hooks can call
 *   simple, well-named functions instead of dealing with `fetch` directly.
 *
 * Key behaviors & error handling:
 * - `authFetch` centralizes HTTP error handling: non-OK responses throw an
 *   `Error` with `status` and optional `body` fields for better diagnostics.
 * - `checkResponse` attempts to parse JSON and falls back to throwing when
 *   responses are not OK.
 *
 * Considerations:
 * - The base URL is currently `http://localhost:3001/` and may be overridden
 *   for other environments. Consumers should handle re-tries and network
 *   failure modes where appropriate.
 *
 * @packageDocumentation
 */
import { Assignment, Century, Cohort, Contubernium, Duty, Task, User, Watch } from "./Types";

// Modify the following line to replace USERID with your user id.
// To find the USERID, look at your terminal prompt when you run the service.
// For example if it is ou@jupyter-1234:~$ then the USERID is 1234
export const apibase = "/user/USERID/proxy/3001/";

// Warn if the USERID is not set
if (apibase.includes("USERID")) {
 throw("You need to set the USERID in the TicketingService.ts file");
}

// use the following line if running on your own machine
// export const apibase = "http://localhost:3001/";

/**
 * checkResponse
 *
 * Try to parse a `Response` body as JSON. If the response is not OK and
 * contains no JSON body this helper throws a generic `API_ERROR` to give
 * callers a consistent error shape.
 *
 * @param response - fetch Response object
 * @returns parsed JSON body or `null` when no JSON is available
 */
async function checkResponse(response: Response) {
  let json: any = null;
  try {
    json = await response.json();
  } catch (e) {
    // If the response isn't JSON, throw a generic error
    if (!response.ok) {
      const err = new Error(`${response.status}: ${response.statusText}`);
      (err as any).code = 'API_ERROR';
      throw err;
    }
  }
  return json;
}

let authToken: string | null = null;

/**
 * setAuthToken
 *
 * Set the module-scoped authentication token used by `authFetch`.
 *
 * @param t - bearer token string or `null` to clear authentication
 */
function setAuthToken(t: string | null) {
  authToken = t;
}

/**
 * authHeaders
 *
 * Build headers with Authorization when an auth token is present.
 *
 * @param existing - optionally merge with existing headers
 * @returns headers object to attach to `fetch` requests
 */
function authHeaders(existing?: Record<string,string>) {
  const h: Record<string,string> = existing ? { ...existing } : {};
  if (authToken) h['Authorization'] = `Bearer ${authToken}`;
  return h;
}

/**
 * authFetch
 *
 * Wrapper around `fetch` that injects auth headers and converts non-OK
 * responses into thrown `Error` objects with `status` and optional `body`.
 *
 * @param input - RequestInfo or URL string
 * @param init - optional RequestInit
 * @returns the underlying `Response` when successful
 */
async function authFetch(input: RequestInfo, init?: RequestInit) {
  const url = typeof input === 'string' ? input : (input as Request).url;
  const merged: RequestInit = { ...(init || {}) };
  const existingHeaders = (init && init.headers) ? (init.headers as Record<string,string>) : undefined;
  merged.headers = authHeaders(existingHeaders);
  try {
    const resp = await fetch(url, merged);
    // Centralize HTTP error handling: throw for non-ok responses so callers
    // receive consistent Error objects with `status` and optional `body`.
    if (!resp.ok) {
      const err = new Error(resp.statusText);
      (err as any).status = resp.status;
      (err as any).code = 'API_ERROR';
      try {
        const text = await resp.text();
        if (text) {
          try { (err as any).body = JSON.parse(text); } catch (_e) { (err as any).body = text; }
          const bodyStr = typeof (err as any).body === 'string' ? (err as any).body : JSON.stringify((err as any).body);
          err.message = `${err.message} (${resp.status}: ${bodyStr})`;
        }
      } catch (_e) { /* ignore body parsing errors */ }
      throw err;
    }
    return resp;
  } catch (e: any) {
    (e as any).code = 'API_ERROR';
    throw e;
  }
}

/**
 * login
 *
 * Authenticate a user by userid. On success the function stores the
 * returned token internally so subsequent `authFetch` calls are authorized.
 *
 * @param userid - identifier for the user (dev-mode behaviour)
 * @returns a `User` object as returned by the API
 */
async function login(userid: string) {
  const res = await fetch(apibase + 'auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userid })
  });
  const body = await checkResponse(res);
  if (body && body.token) setAuthToken(body.token);
  return body?.user as Promise<User>;
}


/**
 * logout
 *
 * Clear any stored authentication token.
 */
function logout() { setAuthToken(null); }

/**
 * getAuthToken
 *
 * Return the current stored auth token (or `null`). Useful for integrating
 * with other libraries or debugging.
 *
 * @returns auth token string or `null`
 */
function getAuthToken() { return authToken; }

/**
 * createAssignment
 *
 * Post a new assignment to the API.
 *
 * @param assignment - assignment payload to create
 * @returns the created `Assignment` as returned by the server
 */
async function createAssignment(assignment: Assignment) {
  const res = await authFetch(apibase + 'assignments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(assignment)
  });
  return await checkResponse(res) as Promise<Assignment>;
}

/**
 * deleteAssignment
 *
 * Delete an assignment by id.
 *
 * @param id - assignment id to delete
 * @returns an object indicating success (shape depends on API)
 */
async function deleteAssignment(id: string) {
  const res = await authFetch(apibase + `assignments/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return await checkResponse(res) as Promise<{ success: boolean }>;
}

/**
 * getUserAssignments
 *
 * Retrieve assignments for a single user, optionally from a start date and
 * spanning a number of days.
 *
 * @param userId - user id to fetch assignments for
 * @param from - optional `YYYY-MM-DD` start date
 * @param days - optional number of days to include
 * @returns list of `Assignment` objects
 */
async function getUserAssignments(userId: string, from?: string, days?: number) {
  const params = new URLSearchParams();
  if (from) params.append('from', from);
  if (days !== undefined) params.append('days', days.toString());
  const url = apibase + `users/${encodeURIComponent(userId)}/assignments` + (params.toString() ? `?${params.toString()}` : '');
  const res = await authFetch(url);
  return await checkResponse(res) as Promise<Assignment[]>;
}

/**
 * getAssignmentsByContubernium
 *
 * Fetch assignments filtered by contubernium id.
 *
 * @param contId - contubernium id
 * @returns list of `Assignment` objects
 */
async function getAssignmentsByContubernium(contId: string) {
  const res = await authFetch(apibase + `assignments?contuberniumId=${encodeURIComponent(contId)}`);
  return await checkResponse(res) as Promise<Assignment[]>;
}

/**
 * getContuberniaForCentury
 *
 * Retrieve contubernia for a given century.
 *
 * @param centuryId - century id
 * @returns list of `Contubernium` objects
 */
async function getContuberniaForCentury(centuryId: string) {
  const res = await authFetch(apibase + `centuries/${encodeURIComponent(centuryId)}/contubernia`);
  return (await checkResponse(res)) as Promise<Contubernium[]>;
}

/**
 * getUsersByCentury
 *
 * Fetch users belonging to a specific century.
 *
 * @param centuryId - century id
 * @returns list of `User` objects
 */
async function getUsersByCentury(centuryId: string) {
  const res = await authFetch(apibase + `users?centuryId=${encodeURIComponent(centuryId)}`);
  return (await checkResponse(res)) as Promise<User[]>;
}

/**
 * getDuties
 *
 * Retrieve the list of duties from the API.
 *
 * @returns list of `Duty` objects
 */
async function getDuties() {
  const res = await authFetch(apibase + 'duties');
  return (await checkResponse(res)) as Promise<Duty[]>;
}

/**
 * getTasks
 *
 * Retrieve the list of tasks from the API.
 *
 * @returns list of `Task` objects
 */
async function getTasks() {
  const res = await authFetch(apibase + 'tasks');
  return (await checkResponse(res)) as Promise<Task[]>;
}

/**
 * getWatches
 *
 * Retrieve the list of watches (time slots) from the API.
 * 
 * NOT IMPLEMENTED
 *
 * @returns list of `Watch` objects
 */
async function getWatches() {
}

/**
 * getCenturies
 *
 * Fetch the configured centuries available in the system.
 *
 * @returns list of `Century` objects
 */
async function getCenturies() {
  const res = await authFetch(apibase + 'centuries');
  return (await checkResponse(res)) as Promise<Century[]>;
}

/**
 * getCenturiesDutiesForDate
 *
 * Retrieve duties for all centuries for a specific date.
 *
 * @param date - date in `YYYY-MM-DD` format
 * @returns list of century duty records
 */
async function getCenturiesDutiesForDate(date: string) {
  const res = await authFetch(apibase + `centuries/duties/${encodeURIComponent(date)}`);
  return (await checkResponse(res)) as Promise<Century[]>;
}

/**
 * swapDuties
 *
 * Swap the rotation positions of two duties by id. Typically used to move
 * duties up or down in the rotation.
 *
 * @param id - duty id to swap
 * @param otherId - other duty id to swap with
 * @returns operation result object from the API
 */
async function swapDuties(id: string, otherId: string) {
  const res = await authFetch(apibase + `duties/${encodeURIComponent(id)}/swap/${encodeURIComponent(otherId)}`, { method: 'PUT' });
  return await checkResponse(res) as Promise<{ success: boolean }>;
}

// Get duty for a century on a specific date (YYYY-MM-DD)
/**
 * getDutyForCenturyOnDate
 *
 * Retrieve the duty assigned to a century on a specific date.
 *
 * @param centuryId - century id
 * @param date - date in `YYYY-MM-DD` format
 * @returns `Duty` for the century/date
 */
async function getDutyForCenturyOnDate(centuryId: string, date: string) {
  const res = await authFetch(apibase + `centuries/${encodeURIComponent(centuryId)}/duty/${encodeURIComponent(date)}`);
  return (await checkResponse(res)).duty as Promise<Duty>;
}

// Get assignments for a century overlapping a specific date (YYYY-MM-DD)
/**
 * getAssignmentsForCenturyOnDate
 *
 * Get assignments for a century overlapping a given date.
 *
 * @param centuryId - century id
 * @param date - date in `YYYY-MM-DD` format
 * @returns list of `Assignment` objects
 */
async function getAssignmentsForCenturyOnDate(centuryId: string, date: string) {
  const res = await authFetch(apibase + `centuries/${encodeURIComponent(centuryId)}/assignments/${encodeURIComponent(date)}`);
  return (await checkResponse(res)) as Promise<Assignment[]>;
}

/**
 * getCohortForCentury
 *
 * Fetch cohort information for a century.
 *
 * @param centuryId - century id
 * @returns `Cohort` object
 */
async function getCohortForCentury(centuryId: string) {
  const res = await authFetch(apibase + `centuries/${encodeURIComponent(centuryId)}/cohort`);
  return (await checkResponse(res)) as Promise<Cohort>;
}

/**
 * getNextUnassignedDate
 *
 * Search forward from an optional start date for the next date with no
 * assigned duty for the given century.
 *
 * @param centuryId - century id to search for
 * @param from - optional start date `YYYY-MM-DD`
 * @param maxDays - search horizon in days
 * @returns object containing the next unassigned `date` if found
 */
async function getNextUnassignedDate(centuryId: string, from?: string, maxDays: number = 365) {
  const params = new URLSearchParams();
  if (from) params.append('from', from);
  if (maxDays) params.append('maxDays', String(maxDays));
  const url = apibase + `centuries/${encodeURIComponent(centuryId)}/next-unassigned` + (params.toString() ? `?${params.toString()}` : '');
  const res = await authFetch(url);
  return (await checkResponse(res)) as Promise<{ date: string }>;
}

export const RosterService = {
  login,
  logout,
  getAuthToken,
  createAssignment,
  deleteAssignment,
  getUserAssignments,
  getAssignmentsByContubernium,
  getContuberniaForCentury,
  getUsersByCentury,
  getDuties,
  getTasks,
  getWatches,
  getCenturies,
  getCenturiesDutiesForDate,
  swapDuties,
  getDutyForCenturyOnDate,
  getAssignmentsForCenturyOnDate,
  getCohortForCentury,
  getNextUnassignedDate
};

export default RosterService;
