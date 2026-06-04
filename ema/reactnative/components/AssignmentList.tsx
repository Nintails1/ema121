/**
 * AssignmentList
 *
 * A thin wrapper around `FlatList` that renders `AssignmentItem` rows.
 *
 * Usage:
 * - Provide `assignments` array and optional `onDelete` handler. Optionally
 *   supply an `emptyComponent` to show when there are no assignments.
 *
 * Intent:
 * - Encapsulate list rendering specifics so callers don't repeat keyExtractor
 *   or renderItem logic.
 *
 * Considerations:
 * - Keep data shaping and filtering in parent components; this component
 *   focuses solely on presentation.
 *
 * @packageDocumentation
 */
import React from 'react';
import { FlatList, Text } from 'react-native';
import AssignmentItem from './AssignmentItem';
import type { Assignment} from '../libraries/Types';

type AssignmentListProps = {
  assignments: Assignment[];
  onDelete?: (assignment: Assignment) => void;
  emptyComponent?: React.ReactElement | React.ComponentType<any> | null;
  testID?: string;
}

export default function AssignmentList({ assignments, onDelete, emptyComponent, testID = 'assignment' }: AssignmentListProps) {
  return (
    <FlatList
      data={assignments}
      keyExtractor={(a) => a.id}
      ListEmptyComponent={emptyComponent}
      renderItem={({ item }) => (
        <AssignmentItem assignment={item} testID={testID} />
      )}
      testID={`${testID}-list`}
    />
  );
}
