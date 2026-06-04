import React from 'react';
import RosterService from './RosterService';
import type { Assignment, Watch, Task, User, Century, Contubernium, Cohort, Duty } from './Types';
import { refreshMetadata, type Metadata } from './Metadata';
import { formatDateYMD } from './DateHelpers';

/**
 * State returned by the `useRoster` hook.
 */
export type UseRosterState = Metadata & {
  selectedDate: string;
  assignments: Assignment[];
  duty: Duty | null;
  contuberniaAvailabilityMap: Record<string, Contubernium[]>;
}

export type UseRosterActions = {
  setDate: (d: string) => Promise<void>;
  findNextUnassigned: (fromDate?: string) => Promise<boolean>;
  assignWatch: (payload: Assignment) => Promise<boolean>;
  deleteAssignment: (id: string) => Promise<boolean>;
  refresh: () => Promise<void>;
  watchHasAvailabilityForTask: (task: Task, watch: Watch) => boolean;
  isContuberniumTakenFor: (watch: Watch) => boolean;
  availableContuberniaFor: (watch: Watch) => Contubernium[];
  availableLegionariesFor: (watch: Watch) => User[];
  availableCenturiesFor: (watch: Watch) => Century[];
  availableCohortsFor: (watch: Watch) => Cohort[];
  isLegionaryTakenFor: (user: User, watch: Watch) => boolean;
  isCenturyTakenFor: (watch: Watch) => boolean;
  isCohortTakenFor: (watch: Watch) => boolean;
  
}

export default function useRoster(user: User, initialDate?: string): { state: UseRosterState; actions: UseRosterActions } {
  const today = formatDateYMD(new Date());
  const [metaData, setMetaData] = React.useState<Metadata>({ users: [], watches: [], tasks: [], contubernia: [], centuries: [], duties: [], user: user, cohort: null });
  const [selectedDate, setSelectedDate] = React.useState<string>(initialDate ?? today);
  const [assignments, setAssignments] = React.useState<Assignment[]>([]);
  const [duty, setDuty] = React.useState<any>(null);

 /**
   * Return a display label for the task or duty associated with an assignment.
   */
  function getAssignmentLabels(assignments: Assignment[], duty: Duty, meta: Metadata): Assignment[] {
    assignments.forEach((a) => {
      if (a.taskId) {
        const t = (meta.tasks || []).find((x: any) => x.id === a.taskId);
        a.label = t ? (t.name || t.id) : (a.taskId || 'Task');
      } else {
        a.label = duty ? (duty.name || duty.id) : 'Duty';
      }
    });
    return assignments;
  }

/**
 * Return a human-friendly label for the assignee attached to an assignment.
 * Falls back to 'Unassigned' when no label fields are present.
 */
function getAssigneeLabels(assignments: Assignment[]): Assignment[] {
  assignments.forEach((a) => {
    if (!a) return 'Unassigned';
    else if (a.assigneeUserName) a.assigneeLabel = a.assigneeUserName;
    else if (a.assigneeContuberniumName) a.assigneeLabel = a.assigneeContuberniumName;
    else if (a.assigneeCenturyName) a.assigneeLabel = a.assigneeCenturyName;
    else if (a.assigneeCohortName) a.assigneeLabel = a.assigneeCohortName;
    else a.assigneeLabel = 'Unassigned';
  });
  return assignments;
}

/**
 * Return a human-friendly label for the watch attached to an assignment.
 */
  function getWatchLabels(assignments: Assignment[], meta: Metadata): Assignment[] {
    return assignments.map((a) => {
      const watch = (meta.watches || []).find((w) => w.id === a.watchId); 
      return {
        ...a,
        watchLabel: watch ? (watch.name || watch.id) : a.watchId
      };
    });
  }

  /**
   * Loads assignments for the selected day
   * @returns 
   */
  const refresh = React.useCallback(async (date?: string, md?: Metadata) => {
    if (!RosterService.getAuthToken() ) return;
    const d = date ?? selectedDate;
    const meta = md ?? metaData;

    try {
      if (user.roleId === 'CENTURION') {
        // get todays duty for century
        const duty1 = await RosterService.getDutyForCenturyOnDate(user.centuryId, d);
        setDuty(duty1);

        // get assignments for date
        const assignments = await RosterService.getAssignmentsForCenturyOnDate(user.centuryId, d);

        // enrich assignments with labels
        setAssignments(getWatchLabels(getAssigneeLabels(getAssignmentLabels(assignments, duty1, meta)), meta));
      } else {
        const duty1 = await RosterService.getDutyForCenturyOnDate(user.centuryId, d);
        setDuty(duty1);

        //get d-31
        const dateMinus31 = new Date(new Date(d).getTime() - 31 * 24 * 60 * 60 * 1000);
        const dMinus31 = formatDateYMD(dateMinus31);

        const assignments = await RosterService.getUserAssignments(user.id, dMinus31, 93);
        setAssignments(getWatchLabels(getAssigneeLabels(getAssignmentLabels(assignments, duty1, meta)), meta));
      }
    } catch (e) {
      console.warn('Error getting assignments: ', e);
      setAssignments([]);
    }
  }, [selectedDate, user]);

  const setDate = React.useCallback(async (d: string) => {
    if (d === selectedDate) return;
    setSelectedDate(d);
  }, [selectedDate]);

  const findNextUnassigned = React.useCallback(async (fromDate?: string) => {
    if (user.roleId !== 'CENTURION') return null;
    try {
      const res: any = await RosterService.getNextUnassignedDate(user.centuryId, fromDate || selectedDate, 365);
      const date = res && (res.date || (typeof res === 'string' && res)) ? (res.date || res) : null;
      if (date) {
        setSelectedDate(date);
        //await refresh(date);
        return date;
      }
      return null;
    } catch (e) {
      return null;
    }
  }, [selectedDate, user, refresh]);

  const assignWatch = React.useCallback(async (payload: Assignment) => {
    if (user.roleId !== 'CENTURION') return false;
    try {
      await RosterService.createAssignment(payload);
      await refresh();
      return true;
    } catch (e) {
      console.warn('Error assigning watch: ', e);
      throw e;
    }
  }, [refresh, user]);
  
  const deleteAssignment = React.useCallback(async (id: string) => {
    if (user.roleId !== 'CENTURION') return false;
    try {
      const result = await RosterService.deleteAssignment(id);
      await refresh();
      return result.success;
    } catch (e) {
      console.warn('Error deleting assignment: ', e);
      throw e;
    }
  }, [refresh, user]);

  const watchHasAvailabilityForTask = (task: Task, watch: Watch) => {
    let taken = false;

    if (task.scale === 'cohort') {
      // There must not be any assignment for this watch in the cohort
      taken = assignments.some((a: Assignment) => {
        return a.watchId === watch.id;
      });
      return !taken;
    }

    if (task.scale === 'century') {
      // The watch is not available if there is any assignment for this watch for the century
      // or for any contubernium or user in the century or the cohort the century is part of.
      taken = assignments.some((a: Assignment) => {
        return a.watchId === watch.id && a.originCenturyId === user.centuryId && (
          a.centuryId === user.centuryId || a.contuberniumId != null || a.userId != null || a.cohortId != null
        );
      });
      return !taken;
    }

    if (task.scale === 'contubernium') {
      return !isContuberniumTakenFor(watch);
    }

    if (task.scale === 'legionary') {
      return !isLegionaryTakenFor(user, watch);
    }

    return false;
  };

  const contuberniaAvailabilityMap = React.useMemo(() => {
    const map: Record<string, Contubernium[]> = {};
    const contubernia = metaData.contubernia;
    const users = metaData.users;
    const watchesList = metaData.watches;

    watchesList.forEach((w) => {
      const centuryOrCohortAssigned = assignments.some((a: Assignment) =>
        a.watchId === w.id && (a.centuryId === user.centuryId || a.cohortId != null)
      );

      // If the century or corhort is assigned, no contubernia are available
      if (centuryOrCohortAssigned) {
        map[w.id] = [];
        return;
      }

      const available = contubernia.filter((c: Contubernium) => {
        // is this contubernium already assigned to this watch?
        const contAssigned = assignments.some((a: Assignment) => a.watchId === w.id && a.contuberniumId === c.id);
        // are any legionaries in this contubernium assigned to this watch?
        const anyUserAssigned = users
          .filter((u: User) => u.contuberniumId === c.id && u.roleId === 'LEGIONARY')
          .some((u: User) => assignments.some((a: Assignment) => a.watchId === w.id && (a.userId === u.id || a.contuberniumId === u.contuberniumId)));

        return !(contAssigned || anyUserAssigned);
      });

      map[w.id] = available;
    });

    return map;
  }, [assignments, metaData.contubernia, metaData.users, metaData.watches, user.centuryId]);

  const availableContuberniaFor = (watch: Watch) => {
    return contuberniaAvailabilityMap[watch.id] || [];
  };

  const isContuberniumTakenFor = (watch: Watch) => {
    return availableContuberniaFor(watch).length === 0;
  }
  const legionariesAvailabilityMap = React.useMemo(() => {
    const map: Record<string, User[]> = {};
    const users = metaData.users;
    const watchesList = metaData.watches;

    watchesList.forEach((w) => {
      const centuryOrCohortAssigned = assignments.some((a: Assignment) =>
        a.watchId === w.id && (a.centuryId === user.centuryId || a.cohortId != null)
      );

      if (centuryOrCohortAssigned) {
        map[w.id] = [];
        return;
      }

      const available = users
        .filter((u: User) => u.centuryId === user.centuryId && u.roleId === 'LEGIONARY')
        .filter((u: User) => {
          // user explicitly assigned or assigned via their contubernium
          const assigned = assignments.some((a: Assignment) =>
            a.watchId === w.id && (a.userId === u.id || a.contuberniumId === u.contuberniumId)
          );
          return !assigned;
        });

      map[w.id] = available;
    });

    return map;
  }, [assignments, metaData.users, metaData.watches, user.centuryId]);

  const availableLegionariesFor = (watch: Watch) => {
    return legionariesAvailabilityMap[watch.id] || [];
  };

  const isLegionaryTakenFor = (user: User, watch: Watch) => {
    return availableLegionariesFor(watch).length === 0;
  }

  const centuriesAvailabilityMap = React.useMemo(() => {
    const map: Record<string, Century[]> = {};
    const centuries = metaData.centuries || [];
    const watchesList = metaData.watches || [];

    watchesList.forEach((w) => {
      const assigned = assignments.some((a: Assignment) =>
        a.watchId === w.id && a.originCenturyId === user.centuryId && (
          a.centuryId === user.centuryId ||
          a.cohortId != null ||
          a.contuberniumId != null ||
          a.userId != null
        )
      );
      const century = centuries.find((c: Century) => c.id === user.centuryId);
      map[w.id] = !assigned && century ? [century] : [];
    });

    return map;
  }, [assignments, metaData.watches, metaData.centuries, user.centuryId]);

  const availableCenturiesFor = (watch: Watch) => {
    return centuriesAvailabilityMap[watch.id] || [];
  };

  const cohortsAvailabilityMap = React.useMemo(() => {
    const map: Record<string, Cohort[]> = {};
    const cohort = metaData.cohort;
    const watchesList = metaData.watches || [];

    watchesList.forEach((w) => {
      if (!cohort) {
        map[w.id] = [];
        return;
      }

      const unavailable = assignments.some((a: Assignment) =>
        a.watchId === w.id 
      );

      map[w.id] = unavailable ? [] : [cohort];
    });

    return map;
  }, [assignments, metaData.cohort, metaData.watches]);

  const availableCohortsFor = (watch: Watch) => {
    return cohortsAvailabilityMap[watch.id] || [];
  };

  const isCenturyTakenFor = (watch: Watch) => {
    return availableCenturiesFor(watch).length === 0;
  };

  const isCohortTakenFor = (watch: Watch) => {
    return availableCohortsFor(watch).length === 0;
  };


  React.useEffect(() => {
    (async () => {
      try {
        const md = await refreshMetadata(user);
        setMetaData(md);
        await refresh(selectedDate, md);
      } catch (e) {
        console.warn('Error loading metadata: ', e);
      }
    })();
  }, [user, selectedDate]);

  const actions = {
    setDate,
    findNextUnassigned,
    assignWatch,
    deleteAssignment,
    refresh, 
    watchHasAvailabilityForTask,
    isContuberniumTakenFor,
    isLegionaryTakenFor,
    availableContuberniaFor,
    availableLegionariesFor,
    availableCenturiesFor,
    availableCohortsFor,
    isCenturyTakenFor,
    isCohortTakenFor
  };

  return {
    state: {
      ...metaData,
      selectedDate,
      assignments,
      duty,
      contuberniaAvailabilityMap
    },
    actions
  };
}




