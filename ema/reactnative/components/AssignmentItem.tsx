/**
 * AssignmentItem
 *
 * A compact, presentational component that renders a single assignment row.
 *
 * Usage:
 * - Render inside lists of `Assignment` objects. Shows the assignee label and
 *   assignment label, and optionally a remove button via `onDelete`.
 *
 * Intent:
 * - Keep presentation simple and stateless. Delegates deletion to the parent
 *   to handle persistence and confirmation.
 *
 * Considerations:
 * - Parent components must ensure `assignment` has the expected shape.
 * - Keep this file free of business logic for easier testing and reuse.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text } from 'react-native';
import common from './CommonStyles';
import TouchableButton from './TouchableButton';
import type { Assignment } from '../libraries/Types';

type AssignmentItemProps = {
  assignment: Assignment;
  onDelete?: (assignment: Assignment) => void;
  testID?: string;
}

export default function AssignmentItem({ assignment, onDelete, testID = 'assignment' }: AssignmentItemProps) {
  return (
    <View style={common.slotRow} key={assignment.id} testID={`${testID}-${assignment.id}`}>
      <View style={{flex:1}}>
        <Text testID={`${testID}-label-${assignment.id}`}>{assignment.assigneeLabel}: {assignment.label}</Text>
      </View>
    </View>
  );
}
