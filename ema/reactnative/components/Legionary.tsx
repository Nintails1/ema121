/**
 * Legionary
 *
 * A personal calendar view that displays a user's assignments using
 * a calendar component and a `WatchPanel` for the selected date.
 *
 * Usage:
 * - Mount with a `user` and it will load assignments via `useRoster`.
 *
 * Intent:
 * - Provide a glanceable calendar that shows assigned duties/tasks and
 *   allows navigation to inspect a specific date's assignments.
 *
 * Considerations:
 * - Heavy lifting (data retrieval/refresh) is handled by `useRoster`.
 * - Marked dots are used to distinguish duties vs tasks; keep dot colors
 *   consistent with app visual language.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text } from 'react-native';
import common from './CommonStyles';
import useRoster from '../libraries/UseRoster';
import type { User } from '../libraries/Types';
import WatchPanel from './WatchPanel';

export default function Legionary({ user }: { user: User }) {
  const { state, actions } = useRoster(user);

  React.useEffect(() => { 
    actions.refresh(); 
  }, []);

  return (
    <View style={common.container}>
      <Text style={common.title} testID="legionary-title">My schedule</Text>
      <WatchPanel
        testID="legionary-assignments-panel"
        title={'Assignments'}
        assignments={state.assignments.filter(assignment => assignment.date === state.selectedDate)}
        watches={state.watches}
      />
    </View>
  );
}