import React from 'react';
import { View, Text } from 'react-native';
import { showAlert } from '../libraries/PlatformAlert';
import common from './CommonStyles';
import type { UseRosterState, UseRosterActions } from '../libraries/UseRoster';
import PickerBox, { PickerBoxItem } from './PickerBox';
import Panel from './Panel';
import TouchableButton from './TouchableButton';
import type { Watch, Task, User, Contubernium, Assignment, Century, Cohort } from '../libraries/Types';

/**
 * AssignmentForm
 *
 * A form used to create task assignments for a selected `date` and `watch`.
 *
 * Usage:
 * - Controlled by parent components such as roster views; expects a `roster`
 *   object containing `state` and `actions`, and `onCreated`/`onCancel` callbacks.
 *
 * Intent:
 * - Provide a focused UI for selecting watch, task and assignee and then
 *   calling the appropriate `actions` to persist the assignment.
 *
 * Considerations:
 * - Validation is performed locally before submission; parent `actions`
 *   handle persistence and conflict resolution.
 * - Keep heavy availability logic in hooks/helpers (this component consumes
 *   availability data from `roster.state`).
 *
 * @packageDocumentation
 */
function assigneeTypeForScale(scale?: string): 'user'|'contubernium'|'century'|'cohort' {
  const s = (scale || 'contubernium').toLowerCase();
  if (s === 'century') return 'century';
  if (s === 'cohort') return 'cohort';
  if (s === 'legionary' || s === 'user') return 'user';
  return 'contubernium';
}

type AssignmentFormProps = {
  onAssign: (payload: Assignment) => void;
  onCancel?: () => void;
  roster: { state: UseRosterState; actions: UseRosterActions };
  testID?: string;
}

export default function AssignmentForm({ onAssign, onCancel, roster, testID = 'assignment-form' }: AssignmentFormProps) {

  // Roster state
  const { watches: watches, tasks: tasks, users: users, contubernia: contubernia, cohort: cohort, assignments: assignments, selectedDate: selectedDate, user: user } = roster.state;
  const actions = roster.actions;

  // Available assignments context
  const [availableWatches, setAvailableWatches] = React.useState<Watch[]>([]);
  const [availableTasks, setAvailableTasks] = React.useState<Task[]>([]);
  const [availableAssignees, setAvailableAssignees] = React.useState<(User | Contubernium | Century | Cohort)[]>([]);

  // Assignment to be created
  const [watch, setWatch] = React.useState<Watch | undefined>();
  const [task, setTask] = React.useState<Task | undefined>();
  const [assignee, setAssignee] = React.useState<string | undefined>();
  const [assigneeType, setAssigneeType] = React.useState<'user'|'contubernium'|'century'|'cohort'>('contubernium');

  // Recompute available watches/tasks whenever relevant data changes
  React.useEffect(() => {
    // If there is no metadata loaded yet we can't offer choices.
    if (watches.length === 0 || tasks.length === 0) { 
      setAvailableWatches([]); 
      setAvailableTasks([]);  
      setAvailableAssignees([]);
      return; 
    }
    // Filter tasks by whether they have availability on the
    // selected watch, or on any watch when none is selected. This keeps the
    // two pickers consistent and prevents presenting impossible options.
    const availableTasks = tasks.filter(task => {
      if (watch) return actions.watchHasAvailabilityForTask(task, watch);
      return watches.some(w => actions.watchHasAvailabilityForTask(task, w));
    });

    setAvailableTasks(availableTasks);
  }, [watch]); // This function is run if any of these change


  // Recompute available watches/tasks whenever relevant data changes
  React.useEffect(() => {
    // If there is no metadata loaded yet we can't offer choices.
    if (watches.length === 0 || tasks.length === 0) { 
      setAvailableWatches([]); 
      setAvailableTasks([]);  
      setAvailableAssignees([]);
      return; 
    }

    // Determine which watches have any availability for the currently
    // selected task (when present) or for any task otherwise. This uses the
    // centralized `actions.watchHasAvailablilityForTask` helper so availability
    // rules stay in one place (e.g. excludes already-assigned slots).
    const availableWatches = watches.filter(watch => {
      if (task) return actions.watchHasAvailabilityForTask(task, watch);
      return tasks.some(t => actions.watchHasAvailabilityForTask(t, watch));
    });

    setAvailableWatches(availableWatches);
  }, [task, assignments]); // This function is run if any of these change

  // Handle form submission to create the assignment
  const submit = () => {
    // Validate inputs
    if (!assignee) { showAlert('Please pick an assignee'); return; }
    if (!watch) { showAlert('Please pick a watch'); return; }
    if (!task) { showAlert('Please pick a task'); return; }

    const payload: Assignment = {
      id: `a-${Date.now()}`,
      date: selectedDate,
      watchId: watch.id,
      taskId: task.id
    };

    if (assigneeType === 'contubernium') payload.contuberniumId = assignee ;
    else if (assigneeType === 'user') payload.userId = assignee;
    else if (assigneeType === 'century') payload.centuryId = assignee;
    else if (assigneeType === 'cohort') payload.cohortId = assignee;

    onAssign(payload);
  };

  // Compute available assignees for the selected watch and task
  React.useEffect(() => {
    // Require both a watch and a task before showing assignees
    if (!watch || !task) {
      setAvailableAssignees([]);
      return;
    }
    // Use centralized helpers for assignee availability. These helpers take
    // into account the current date/watch/task and return only candidates who
    // are valid to assign (e.g. not already assigned elsewhere).
    if (assigneeType === 'contubernium') {
      setAvailableAssignees(actions.availableContuberniaFor(watch));
    } 
    else if (assigneeType === 'user') {
      setAvailableAssignees(actions.availableLegionariesFor(watch));
    } 
    else if (assigneeType === 'century') {
      setAvailableAssignees(actions.availableCenturiesFor(watch));
    } 
    else if (assigneeType === 'cohort') {
      setAvailableAssignees(actions.availableCohortsFor(watch));
    }
  }, [watch, task, assigneeType]); // This function is run if any of these change

  return (
    <Panel testID={testID} title="Assign Task">
      {availableWatches.length === 0 ? <Text>No watches available</Text> : (
        <PickerBox<Watch>
          title='Watch'
          testID={`${testID}-watch-picker`}
          items={availableWatches}
          onSelect={(s) => setWatch(s)}
          emptyMessage={'No watches available'}
        />
      )}
      {availableTasks.length > 0 && (
        <PickerBox<Task>
          title='Task'
          testID={`${testID}-task-picker`}
          items={availableTasks}
          onSelect={(t) => {
            setTask(t);
            setAssigneeType(assigneeTypeForScale(t.scale));
          }}
          emptyMessage={'No tasks available'}
        />
      )}
      <PickerBox<User|Contubernium|Century|Cohort>
        title='Assignee'
        testID={`${testID}-assignee-picker`}
        items={availableAssignees}
        onSelect={(i) => setAssignee(i.id)}
        emptyMessage={'Please select a watch and a task to choose assignees'}
      />
  
      <View style={common.buttonRow}>
        <TouchableButton
          title="Cancel"
          onPress={() => {
            setTask(undefined);
            setWatch(undefined);
            setAssignee(undefined);
            setAvailableAssignees([]);
            if (onCancel) onCancel();
          }}
          style={common.smallButton} textStyle={common.smallButtonText}
          testID={`${testID}-cancel-button`}
        />
        <TouchableButton
          title="Create assignment"
          onPress={submit}
          disabled={!(assignee && watch && task)}
          style={common.smallButton} textStyle={common.smallButtonText}
          testID={`${testID}-create-button`}
        />
      </View>
    </Panel>
  );
}



