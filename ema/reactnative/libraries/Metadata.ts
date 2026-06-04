/**
 * Metadata
 *
 * Helpers for loading and representing the application's metadata (users,
 * tasks, watches, duties, contubernia, centuries and cohort information).
 *
 * Exports:
 * - `Metadata` type: aggregated shape of the fetched metadata.
 * - `refreshMetadata(user)`: parallel fetch of metadata appropriate for the
 *    provided user (loads century-specific data for managers and a minimal
 *    set for normal users).
 *
 * Intent:
 * - Centralize logic for concurrently loading related metadata and shape the
 *   returned result into a single convenient object consumed by `useRoster`.
 *
 * Considerations:
 * - This helper expects `RosterService` to provide fully-formed API helpers
 *   and relies on `user.role` to determine scope. Consumers should guard
 *   against empty results where authentication is missing.
 *
 * @packageDocumentation
 */
import RosterService from './RosterService';
import type { Contubernium, Century, User, Task, Watch, Cohort, Duty } from './Types';

export type Metadata = {
    centuries?: Century[];
    cohort?: Cohort | null;

    users: User[];
    tasks: Task[];
    duties: Duty[];
    watches: Watch[];
    contubernia: Contubernium[];
    user: User;
};

// a fallback list of watches if the API has not yet been implemented.
const fallbackWatches: Watch[] = [
    { id: 'watch1', name: 'Morning Watch', startHour: '06:00', endHour: '12:00' },
    { id: 'watch2', name: 'Afternoon Watch', startHour: '12:00', endHour: '18:00' },
    { id: 'watch3', name: 'Evening Watch', startHour: '18:00', endHour: '00:00' },
]

/**
 * refreshMetadata
 *
 * Fetch and aggregate metadata required by the roster app for the provided
 * `user`. The function concurrently requests duties, tasks, watches,
 * contubernia and other related information and returns a typed `Metadata`
 * object.
 *
 * @param user - current logged-in user used to scope century-specific data
 * @returns aggregated `Metadata` ready for consumption by `useRoster` and UI
 * components
 */
export async function refreshMetadata(user: User): Promise<Metadata> {
    const out: Metadata = { contubernia: [], centuries: [], users: [], tasks: [], watches: [], cohort: null, duties: [], user: user };

    // Dont try to load data if user is not logged in.
    if (!RosterService.getAuthToken()) return out;

    // Get the metadata that exists for any user
    const promises: any = {
        duties: RosterService.getDuties(),
        tasks: RosterService.getTasks(),
        contubernia: RosterService.getContuberniaForCentury(user.centuryId),
        centuries: RosterService.getCenturies()
    };

    // Default to fallback watches if the API is not implemented
    out.watches = fallbackWatches;
  
    if (user.roleId === 'CENTURION' || user.roleId === 'PREFECT') {
        // For centurions and prefects, fetch century-wide metadata
        promises.users = RosterService.getUsersByCentury(user.centuryId);
        promises.cohort = RosterService.getCohortForCentury(user.centuryId);
    } else {
        promises.users = [user];
    }  

    // Now we go and get all the data in parallel
    try {
        const results = await Promise.all(Object.values(promises));
        const keys = Object.keys(promises);
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            const val = results[i];
            if (k === 'contubernia') out.contubernia = Array.isArray(val) ? val : [];
            else if (k === 'centuries') out.centuries = Array.isArray(val) ? val : [];
            else if (k === 'users') out.users = Array.isArray(val) ? val : [];
            else if (k === 'tasks') out.tasks = Array.isArray(val) ? val : [];
            else if (k === 'watches') out.watches = Array.isArray(val) ? val : [];
            else if (k === 'cohort') out.cohort = (val as Cohort) ?? null;
            else if (k === 'duties') out.duties = Array.isArray(val) ? val : [];
        }
    } catch (e: any) {
        throw new Error('Failed to refresh metadata: ' + (e?.message || String(e)));
  }
  return out;
};

export default { refreshMetadata };
