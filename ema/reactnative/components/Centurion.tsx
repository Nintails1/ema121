/**
 * Centurion
 *
 * Top-level roster view used by centurions. Shows the selected date, duty
 * information, assignments, and controls to assign or delete items.
 *
 * Usage:
 * - Mount with a `user` object; uses `useRoster` internally to load state and
 *   actions for the user's century.
 *
 * Intent:
 * - Provide an overview and management surface for a single century's duty
 *   assignments while exposing controls to assign tasks and adjust dates.
 *
 * Considerations:
 * - Actions that mutate state are delegated to `useRoster`/`actions`.
 * - Be careful with date navigation to avoid loading data for disallowed
 *   ranges; UI prevents navigating before today.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { showAlert } from '../libraries/PlatformAlert';
import TouchableButton from './TouchableButton';
import common from './CommonStyles';
import useRoster from '../libraries/UseRoster';
import AssignmentForm from './AssignmentForm';
import Panel from './Panel';
import Table from './Table';
import { formatDateYMD } from '../libraries/DateHelpers';
import DateSelector from './DateSelector';
import type { Assignment, Century, User, Watch, Contubernium } from '../libraries/Types';
import WatchPanel from './WatchPanel';

/**
 * True when the provided assignments list contains items originating from
 * other centuries (not equal to `currentCenturyId`).
 */
function hasAssignmentsFromOtherCenturies(assignments: Assignment[] = [], currentCenturyId?: string): boolean {
  if (!currentCenturyId) return false;
  // True if any assignment has an `originCenturyId` that differs from the
  // currently viewed century. Used to decide whether to render cross-century
  // sections (for e.g. pilus prior  viewing other centuries' assignments).
  return (assignments || []).some(a => {;
    return !!(a.originCenturyId && a.originCenturyId !== currentCenturyId);
  });
}

/**
 * Group assignments by their origin century (excluding the current century).
 */
function groupByOrigin(assignments: Assignment[] = [], currentCenturyId?: string): Array<[string, Assignment[]]> {
  const groups: Record<string, Assignment[]> = {};
  (assignments || []).forEach(a => {
    const origin = a.originCenturyId;
    if (origin && origin !== currentCenturyId) {
      groups[origin] = groups[origin] || [];
      groups[origin].push(a as Assignment);
    }
  });
  // Return an array of [originCenturyId, assignments[]] pairs for rendering.
  // This allows the UI to show separate panels per origin century.
  return Object.keys(groups).map(k => [k, groups[k]] as [string, Assignment[]]);
}

export default function Centurion({ user }: { user: User }) {
  const { state, actions } = useRoster(user);
  const { selectedDate, watches, assignments, duty, centuries } = state;
  const [assignTaskFormVisible, setShowAssignmentForm] = React.useState(false);

  const changeDate = async (deltaDays: number) => {
    const [y, m, day] = selectedDate.split('-').map(Number);
    const d = new Date(y, (m || 1) - 1, day || 1);
    d.setDate(d.getDate() + deltaDays);
    const newDate = formatDateYMD(d);
    // Do not allow browsing before today
    if (newDate < formatDateYMD(new Date())) return;
    await actions.setDate(newDate);
  };

  const findNext = async () => {
    try {
      const date = await actions.findNextUnassigned();
      if (!date) showAlert('Not found', 'No unassigned duty found');
    } catch (e) {
      // Surface search errors to the user; this operation hits the API and
      // may fail due to networking or server-side errors.
      showAlert('Search failed', e instanceof Error ? e.message : '');
    }
  };

  const onAssign = async (assignment: Assignment) => {
    try {
      if (assignment.date === '') {
        assignment.date = selectedDate;
      }

      // Delegate assignment creation to the roster actions so the global
      // state and availability maps are kept consistent. Notify the user on
      // success/failure.
      const ok = await actions.assignWatch(assignment);

      if (ok) showAlert('Assigned');
      else showAlert('Assignment failed');

      // Close the assignment form after a successful assignment
      setShowAssignmentForm(false);
    } catch (e) {
      showAlert('Assignment failed', e instanceof Error ? e.message : '');
    }
  };

  return (
    <ScrollView style={common.container}>
      {/* Allows selection of the date to view */}
      <DateSelector selectedDate={selectedDate} onSetToday={() => actions.setDate(formatDateYMD(new Date()))} onChangeDate={(d) => changeDate(d)} />

      {/* Shows duty for the selected date for the century */}
      <View style={common.twoColumn}>
        <View style={[common.section, common.colLeft]}>
          <Text style={{fontWeight:'600'}}>Duty on {selectedDate}</Text>
          <Text testID={'centurion-duty-name'}>{duty ? (duty.name || duty.id) : 'No duty assigned'}</Text>
        </View>
        <TouchableButton 
          title={'Next unassigned →'} 
          testID={'next-unassigned-button'} 
          onPress={findNext} 
          style={[common.smallButton, common.colRight]} 
          textStyle={common.smallButtonText} />
      </View>
      <WatchPanel
          title={'Assignments'}
          assignments={assignments.filter(a => a.originCenturyId === user.centuryId)}
          watches={watches}
          duty={duty}
          contubernia={state.contuberniaAvailabilityMap}
      />



      { // If this is the pilus prior  century, show assignments from other centuries 
        hasAssignmentsFromOtherCenturies(assignments, user.centuryId) &&
        <Panel title={'Cohort'} testID={'cohort-panel'}>
        {
          groupByOrigin(assignments, user.centuryId).map(([centuryId, assignments]) => {
            return (
              <Text>{centuryId}</Text>
            )
          })
        }
        </Panel>
      }

      { !assignTaskFormVisible ? 
        <TouchableButton title='Assign task' onPress={() => setShowAssignmentForm(!assignTaskFormVisible)} style={common.smallButton} textStyle={common.smallButtonText} /> 
       : 
       <AssignmentForm roster={{ state , actions }} onAssign={onAssign} onCancel={() => setShowAssignmentForm(false)} /> }
    </ScrollView>
  );
}

// layout styles moved to commonStyles
