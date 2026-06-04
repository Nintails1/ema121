/**
 * WatchPanel
 *
 * Reusable component that renders watches, the assignments for each watch,
 * and controls to assign contubernia when a duty is present.
 *
 * Usage:
 * - Provide `watches`, the full `assignments` list, optional `duty` and a
 *   `contubernia` availability map. Supply `onAssign` and `onDelete` handlers
 *   to perform actions when the user interacts with the panel.
 *
 * Intent:
 * - Encapsulate watch-specific UI so callers can reuse the same presentation
 *   across different roster screens.
 *
 * Considerations:
 * - When rendering selection pickers, ensure the `contubernia` map is kept
 *   synchronized with available data to avoid empty picks.
 * - Keep heavy logic in parent hooks/services; this panel remains presentational.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text } from 'react-native';
import Panel from './Panel';
import AssignmentList from './AssignmentList';
import PickerBox from './PickerBox';
import TouchableButton from './TouchableButton';
import common from './CommonStyles';
import { Assignment, Contubernium, Duty, Watch } from 'libraries/Types';

type WatchPanelProps = {
  title: string;
  watches: Watch[];
  assignments: Assignment[]
  duty?: Duty | null;
  contubernia?: Record<string, Contubernium[]>;
  onAssign?: (assignment: Assignment) => Promise<void> | void;
  onDelete?: (assignment: Assignment) => void;
  testID?: string;
};

/**
 * Reusable view for a single watch. Renders assignments and
 * assignment controls (picker/assign button).
 */
export default function WatchPanel({title, watches, assignments, duty, contubernia, onAssign, onDelete, testID = 'watch'}: WatchPanelProps) {
  return (
    <Panel title={title} testID={testID}>
      {(watches || []).map((watch: any) => (
        <Panel key={watch.id} title={watch.name} testID={`${testID}-panel-${watch.id}`}>
          <AssignmentList 
            assignments={assignments.filter((a: Assignment) => (a.watchId === watch.id))}  
          />
          { duty &&
            // If a duty exists for the century but this specific watch has
            // no assignment for that duty, render controls to assign a
            // contubernium. The `some` check ensures we don't offer an
            // assign button for watches that already have a duty assignment.
            !assignments.some((a: Assignment) => (a.watchId === watch.id && a.dutyId !== null)) && (
            <View>
              <Text style={common.label}>Contubernium selection</Text>
            </View>
          )}
        </Panel>
      ))}
    </Panel>
  );
}
